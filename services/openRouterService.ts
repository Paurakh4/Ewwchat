import OpenAI from "openai";
import { Message } from "../types";
import { OpenRouterModel } from "../types/database";

// API endpoint - will use Vercel serverless function in production
const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT || '/api/chat';

// Timeout configuration
const REQUEST_TIMEOUT_MS = 30000; // 30 seconds for initial connection
const STREAM_CHUNK_TIMEOUT_MS = 10000; // 10 seconds between chunks
const MAX_RETRIES = 3;
const MAX_CONVERSATION_MESSAGES = 20; // Keep last 20 messages for context

// Helper function for retrying requests with exponential backoff
const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  retries: number = MAX_RETRIES,
  delay: number = 1000
): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    const isRetriable = 
      error.status === 429 || // Rate limit
      error.status === 500 || // Server error
      error.status === 503 || // Service unavailable
      error.name === 'AbortError' || // Timeout
      error.message?.includes('network') || 
      error.message?.includes('timeout');
    
    if (retries > 0 && isRetriable) {
      // Add jitter to prevent thundering herd
      const jitter = Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay + jitter));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

// Helper to get Clerk auth token
const getAuthToken = async (): Promise<string | null> => {
  try {
    // Try to get Clerk session token
    if (window.Clerk && window.Clerk.session) {
      return await window.Clerk.session.getToken();
    }
  } catch (error) {
    console.warn('Could not get auth token:', error);
  }
  return null;
};

// Fetch all models from OpenRouter API (admin function)
export const fetchAllOpenRouterModels = async (): Promise<OpenRouterModel[]> => {
  try {
    const authToken = await getAuthToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch('/api/models', {
      method: 'GET',
      headers,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Failed to fetch models: ${response.statusText}. ${errorData.error?.message || ''}`);
    }
    
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error("Error fetching OpenRouter models:", error);
    throw error;
  }
};

const SYSTEM_INSTRUCTION = `You are a helpful, friendly, and knowledgeable AI assistant. Keep your answers concise unless asked for detail. Use formatting (Markdown) effectively.`;

let currentModel = "openai/gpt-oss-20b:free";

// Store conversation history for context (OpenRouter is stateless)
let conversationHistory: Array<{ role: "system" | "user" | "assistant"; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }> = [];

export const initializeChat = (modelName: string = "google/gemini-2.5-flash-preview") => {
  currentModel = modelName;
  // Reset conversation history for new chat
  conversationHistory = [
    { role: "system", content: SYSTEM_INSTRUCTION }
  ];
};

// Truncate conversation history to prevent unbounded growth
const truncateConversationHistory = () => {
  if (conversationHistory.length <= MAX_CONVERSATION_MESSAGES + 1) {
    return; // +1 for system message
  }
  
  // Keep system message + last N messages
  const systemMessage = conversationHistory[0];
  const recentMessages = conversationHistory.slice(-(MAX_CONVERSATION_MESSAGES));
  conversationHistory = [systemMessage, ...recentMessages];
};

export const sendMessageStream = async (
  text: string,
  image: string | null,
  onChunk: (text: string) => void
): Promise<string> => {
  // Initialize if not already done
  if (conversationHistory.length === 0) {
    initializeChat(currentModel);
  }

  let fullResponse = "";

  try {
    // Build message content
    let messageContent: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;

    if (image) {
      // Multimodal message with image
      messageContent = [
        {
          type: "image_url",
          image_url: {
            url: image, // base64 data URL
          },
        },
        {
          type: "text",
          text: text,
        },
      ];
    } else {
      messageContent = text;
    }

    // Add user message to history
    conversationHistory.push({
      role: "user",
      content: messageContent,
    });
    
    // Truncate history to prevent unbounded growth
    truncateConversationHistory();

    // Get auth token
    const authToken = await getAuthToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    // Call backend API for streaming with timeout and retry logic
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    
    const response = await retryWithBackoff(async () => {
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: conversationHistory,
          model: currentModel,
          stream: true,
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const error = new Error(errorData.error || `API request failed: ${res.statusText}`);
        (error as any).status = res.status;
        throw error;
      }
      
      return res;
    });

    // Process streaming response
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('No response body');
    }

    let buffer = '';
    let lastChunkTime = Date.now();

    while (true) {
      // Check for streaming timeout (no chunk received in STREAM_CHUNK_TIMEOUT_MS)
      if (Date.now() - lastChunkTime > STREAM_CHUNK_TIMEOUT_MS) {
        reader.cancel();
        throw new Error('Stream timeout: no data received for ' + (STREAM_CHUNK_TIMEOUT_MS / 1000) + ' seconds');
      }
      
      const { done, value } = await reader.read();
      
      if (value) {
        lastChunkTime = Date.now();
      }
      
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      buffer += chunk;
      
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        if (trimmedLine.startsWith('data: ')) {
          const data = trimmedLine.slice(6);
          
          if (data === '[DONE]') {
            break;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            
            if (content) {
              fullResponse += content;
              onChunk(content);
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    }

    // Process any remaining buffer
    if (buffer) {
      const lines = buffer.split('\n');
      for (const line of lines) {
        const trimmedLine = line.trim();
        if (trimmedLine.startsWith('data: ')) {
          const data = trimmedLine.slice(6);
          if (data !== '[DONE]') {
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content || '';
              if (content) {
                fullResponse += content;
                onChunk(content);
              }
            } catch (e) {}
          }
        }
      }
    }

    // Add assistant response to history
    conversationHistory.push({
      role: "assistant",
      content: fullResponse,
    });
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }

  return fullResponse;
};

// Helper to clear history (useful for new chat)
export const clearHistory = () => {
  conversationHistory = [
    { role: "system", content: SYSTEM_INSTRUCTION }
  ];
};

// Get current model
export const getCurrentModel = () => currentModel;

// Set custom system instruction (for agents)
export const setSystemInstruction = (instruction: string) => {
  conversationHistory = [
    { role: "system", content: instruction }
  ];
};

// Get default system instruction
export const getDefaultSystemInstruction = () => SYSTEM_INSTRUCTION;
