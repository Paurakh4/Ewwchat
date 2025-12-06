// ============================================
// Vercel Serverless Function - Backend Proxy
// ============================================

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkRateLimits, incrementUserUsage } from './lib/rateLimiting';

// CORS configuration
const allowedOrigins = [
  'http://localhost:3000',
  'https://your-app.vercel.app',
  process.env.VITE_APP_URL || '',
].filter(Boolean);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  const origin = req.headers.origin as string;
  if (allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let userId: string | null = null;

  try {
    // 1. Verify user authentication (Clerk) - REQUIRED for rate limiting
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const { verifyToken } = await import('@clerk/backend');
        const session = await verifyToken(token, {
          secretKey: process.env.CLERK_SECRET_KEY,
        });
        if (session && session.sub) {
          userId = session.sub; // Extract user ID from Clerk session
        }
      } catch (err) {
        console.warn('Auth verification failed:', err);
        // Continue without userId for guest access
      }
    }

    // 2. Server-side rate limiting (if user is authenticated)
    if (userId) {
      const rateLimitCheck = await checkRateLimits(userId);
      if (!rateLimitCheck.allowed) {
        return res.status(429).json({ 
          error: rateLimitCheck.message || 'Rate limit exceeded',
          retryAfter: 3600 // Suggest retry after 1 hour
        });
      }
    }

    // 3. Validate request body
    const { messages, model, stream } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

    // Validate message content length
    const totalLength = messages.reduce((sum, msg) => sum + (msg.content?.length || 0), 0);
    if (totalLength > 100000) {
      return res.status(400).json({ error: 'Message too long' });
    }

    // 4. Call OpenRouter with SERVER-SIDE API key
    const apiKey = process.env.OPENROUTER_API_KEY;
    
    if (!apiKey) {
      console.error('OPENROUTER_API_KEY not set in environment');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // Add timeout to prevent indefinite hangs
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': req.headers.origin || 'https://ewwchat.vercel.app',
          'X-Title': 'EwwChat',
        },
        body: JSON.stringify({
          model: model || 'openai/gpt-3.5-turbo',
          messages,
          stream: stream || false,
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        console.error('OpenRouter error:', error);
        return res.status(response.status).json({ 
          error: error.error?.message || 'API request failed' 
        });
      }

      // Handle streaming response
      if (stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        
        // Pipe the streaming response
        if (response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              
              const chunk = decoder.decode(value, { stream: true });
              res.write(chunk);
            }
          } catch (streamError) {
            console.error('Streaming error:', streamError);
          } finally {
            res.end();
          }
        } else {
          res.end();
        }
      } else {
        // Non-streaming response
        const data = await response.json();
        return res.status(200).json(data);
      }
      
      // Increment usage counter after successful request (fire-and-forget)
      if (userId) {
        incrementUserUsage(userId).catch(err => 
          console.error('Failed to increment usage:', err)
        );
      }
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      
      // Handle timeout errors specifically
      if (fetchError.name === 'AbortError') {
        console.error('OpenRouter request timeout');
        return res.status(504).json({ error: 'Request timeout after 30 seconds' });
      }
      
      console.error('OpenRouter fetch error:', fetchError);
      return res.status(500).json({ error: 'Failed to connect to OpenRouter API' });
    }

  } catch (error) {
    console.error('Chat API error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
