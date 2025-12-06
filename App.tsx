import React, { useState, useEffect, useRef } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { InputArea } from './components/InputArea';
import { ChatMessage } from './components/ChatMessage';
import { Message, AppView, ChatSession } from './types';
import { sendMessageStream, initializeChat } from './services/openRouterService';
import { 
  createChatSession, 
  getChatSessions, 
  getChatMessages, 
  addMessage, 
  deleteChatSession, 
  updateChatSessionTitle 
} from './services/supabaseClient';
import { useAuthRetry } from './hooks/useAuthRetry';
import { SolarHandShakeBoldDuotone, SolarFaceScanSquareLineDuotone } from './components/icons';

const App: React.FC = () => {
  const { user } = useUser();
  const { handleAuthError } = useAuthRetry();
  const [view, setView] = useState<AppView>(AppView.LANDING);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Default closed
  const [currentModel, setCurrentModel] = useState('openai/gpt-oss-20b:free');
  
  // Chat History Management
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Ref for auto-scrolling
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Refs for debounced streaming updates (performance optimization)
  const streamingResponseRef = useRef<string>('');
  const streamingUpdateTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentResponseIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Initialize chat session on mount
    initializeChat(currentModel);
    
    // Check screen size for initial sidebar state
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
    
    // Cleanup on unmount
    return () => {
      if (streamingUpdateTimerRef.current) {
        clearTimeout(streamingUpdateTimerRef.current);
      }
    };
  }, []);

  // Load sessions from DB
  useEffect(() => {
    if (user) {
      loadSessions();
    }
  }, [user]);

  const loadSessions = async () => {
    if (!user) return;
    const dbSessions = await getChatSessions(user.id);
    const mappedSessions: ChatSession[] = dbSessions.map(s => ({
      id: s.id,
      title: s.title,
      messages: [], // We'll load messages on demand
      createdAt: new Date(s.created_at),
      model: s.model
    }));
    setSessions(mappedSessions);
  };

  useEffect(() => {
    // Scroll to bottom whenever messages change
    if (view === AppView.CHAT) {
      const lastMessage = messages[messages.length - 1];
      const isStreaming = lastMessage?.isStreaming;
      
      messagesEndRef.current?.scrollIntoView({ 
        behavior: isStreaming ? 'auto' : 'smooth' 
      });
    }
  }, [messages, view]);



  const handleNewChat = () => {
      setMessages([]);
      setCurrentSessionId(null);
      setView(AppView.LANDING);
      if (window.innerWidth < 768) {
          setIsSidebarOpen(false);
      }
      initializeChat(currentModel);
  };

  const handleSelectSession = async (sessionId: string) => {
      const session = sessions.find(s => s.id === sessionId);
      if (session) {
          setCurrentSessionId(sessionId);
          setView(AppView.CHAT);
          
          // Load messages from DB
          const dbMessages = await getChatMessages(sessionId);
          const mappedMessages: Message[] = dbMessages.map(m => ({
            id: m.id,
            role: m.role as 'user' | 'assistant',
            text: m.content,
            timestamp: new Date(m.created_at),
            image: m.image_url || undefined
          }));
          
          setMessages(mappedMessages);

          // If mobile, close sidebar
          if (window.innerWidth < 768) {
              setIsSidebarOpen(false);
          }
      }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (window.confirm('Are you sure you want to delete this chat?')) {
      const success = await deleteChatSession(sessionId);
      if (success) {
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        if (currentSessionId === sessionId) {
          handleNewChat();
        }
      }
    }
  };

  const handleModelChange = (model: string) => {
      setCurrentModel(model);
      initializeChat(model);
      // If we are in the middle of a chat, this effectively switches the "backend" model for next turn.
      // Standard UX often starts a new chat, but here we'll allow switching mid-stream or for new messages.
  };

  const handleRetry = (messageId: string) => {
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    if (messageIndex === -1 || messages[messageIndex].role !== 'assistant') return;

    // Find the previous user message
    let userMessage: Message | undefined;
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        userMessage = messages[i];
        break;
      }
    }
    if (!userMessage) return;

    // Remove the assistant message and any subsequent messages
    setMessages(prev => prev.slice(0, messageIndex));

    // Resend the user message
    handleSendMessage(userMessage.text, userMessage.image);
  };

  const handleSendMessage = async (text: string, image: string | null) => {
    if ((!text.trim() && !image) || isProcessing) return;

    // Transition to chat view if not already there
    if (view === AppView.LANDING) {
      setView(AppView.CHAT);
    }

    // Initialize session if null
    let sessionId = currentSessionId;
    if (!sessionId) {
        if (user) {
          // Create new session in DB
          const newSessionId = await createChatSession(user.id, currentModel);
          if (newSessionId) {
            sessionId = newSessionId;
            setCurrentSessionId(sessionId);
            
            // Add to local sessions list
            setSessions(prev => [{
                id: sessionId!,
                title: 'New Chat',
                messages: [],
                createdAt: new Date(),
                model: currentModel
            }, ...prev]);
          } else {
            // Fallback to local ID if DB fails
            sessionId = Date.now().toString();
            setCurrentSessionId(sessionId);
          }
        } else {
           // Guest mode (local only)
           sessionId = Date.now().toString();
           setCurrentSessionId(sessionId);
           setSessions(prev => [{
              id: sessionId!,
              title: 'New Chat',
              messages: [],
              createdAt: new Date(),
              model: currentModel
          }, ...prev]);
        }
    }

    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: new Date(),
      image: image || undefined
    };

    setMessages(prev => [...prev, newMessage]);
    setIsProcessing(true);

    // Create a placeholder message for the AI response
    const responseId = (Date.now() + 1).toString();
    const placeholderResponse: Message = {
      id: responseId,
      role: 'assistant',
      text: '',
      timestamp: new Date(),
      isStreaming: true,
    };

    setMessages(prev => [...prev, placeholderResponse]);

    // Fire-and-forget: Save user message to DB (non-blocking)
    if (user && sessionId) {
      const userSessionId = sessionId; // Capture for closure
      Promise.all([
        addMessage(userSessionId, 'user', text, image || undefined),
        // Update title if it's the first message
        (async () => {
          const session = sessions.find(s => s.id === userSessionId);
          if (session && session.title === 'New Chat') {
            const newTitle = text.slice(0, 30) + (text.length > 30 ? '...' : '');
            await updateChatSessionTitle(userSessionId, newTitle);
            setSessions(prev => prev.map(s => s.id === userSessionId ? { ...s, title: newTitle } : s));
          }
        })()
      ]).catch(err => console.error('Background DB save failed:', err));
    }

    let fullResponse = "";
    
    // Initialize streaming refs
    streamingResponseRef.current = '';
    currentResponseIdRef.current = responseId;

    const executeMessageStream = async () => {
      await sendMessageStream(text, image, (chunk) => {
        fullResponse += chunk;
        streamingResponseRef.current += chunk;
        
        // Debounce state updates to reduce re-renders (100ms batching)
        if (streamingUpdateTimerRef.current) {
          clearTimeout(streamingUpdateTimerRef.current);
        }
        
        streamingUpdateTimerRef.current = setTimeout(() => {
          const currentText = streamingResponseRef.current;
          setMessages(prev => prev.map(msg => {
            if (msg.id === currentResponseIdRef.current) {
              return { ...msg, text: currentText };
            }
            return msg;
          }));
        }, 100);
      });
      
      // Clear any pending timer and do final update
      if (streamingUpdateTimerRef.current) {
        clearTimeout(streamingUpdateTimerRef.current);
      }

      // Mark streaming as done with final text
      setMessages(prev => prev.map(msg => {
        if (msg.id === responseId) {
          return { ...msg, text: streamingResponseRef.current, isStreaming: false };
        }
        return msg;
      }));

      // Fire-and-forget: Save assistant message to DB (non-blocking)
      if (user && sessionId) {
        const assistantSessionId = sessionId; // Capture for closure
        addMessage(assistantSessionId, 'assistant', fullResponse)
          .catch(err => console.error('Background DB save failed:', err));
      }
    };

    try {
      await executeMessageStream();
    } catch (error) {
      console.error("Failed to generate response", error);
      
      // Check if it's an auth error (401)
      const isAuthError = await handleAuthError(error, executeMessageStream);
      
      if (!isAuthError) {
        // Not an auth error, show generic error message
        setMessages(prev => prev.map(msg => {
            if (msg.id === responseId) {
              return { 
                  ...msg, 
                  text: msg.text + "\n\n*[System Error: Failed to complete response]*",
                  isStreaming: false 
              };
            }
            return msg;
          }));
      }
      // If it was an auth error, the handleAuthError function will handle showing the sign-in modal
      // and will retry executeMessageStream after successful sign-in
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="relative flex h-screen h-[100dvh] overflow-hidden bg-landing-bg text-text-dark-primary">
      
      {/* Sidebar */}
      <Sidebar 
          isOpen={isSidebarOpen} 
          onClose={() => setIsSidebarOpen(false)}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          sessions={sessions}
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          onNewChat={handleNewChat}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0 transition-[margin,width] duration-150 ease-in-out">
          <Header 
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
            currentModel={currentModel}
            onModelChange={handleModelChange}
            isSidebarOpen={isSidebarOpen}
          />

          <main className="flex-1 overflow-hidden relative flex flex-col isolate">
            {view === AppView.LANDING ? (
              <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:px-6 md:px-8 animate-in fade-in zoom-in-95 duration-500">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/10 rounded-full flex items-center justify-center mb-4 sm:mb-6 transition-transform duration-300 hover:scale-105">
                    <SolarHandShakeBoldDuotone className="text-2xl sm:text-3xl text-gray-200" />
                </div>
                <div className="text-center max-w-2xl px-2">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-gray-200 mb-2 sm:mb-3 leading-tight">How can I help you today?</h1>
                  <p className="text-sm sm:text-base text-gray-400 leading-relaxed">Ask me anything, from writing code to planning your next trip.</p>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto px-3 sm:px-4 md:px-6 py-2 sm:py-4 scroll-smooth">
                <div className="mx-auto w-full max-w-3xl pt-2 pb-2">
                  {messages.map((msg) => (
                    <ChatMessage 
                      key={msg.id} 
                      message={msg} 
                      onRetry={msg.role === 'assistant' ? () => handleRetry(msg.id) : undefined}
                    />
                  ))}
                  <div ref={messagesEndRef} className="h-6 sm:h-8" />
                </div>
              </div>
            )}
          </main>

          {/* Footer Area */}
          <div className="w-full shrink-0 bg-landing-bg">
            <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 md:px-0">
              <InputArea onSend={handleSendMessage} disabled={isProcessing} />
              <div className="text-center pb-3 sm:pb-4 pt-1 text-[11px] sm:text-xs text-gray-500 transition-opacity duration-200">
                  AI can make mistakes. Check important info.
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default App;