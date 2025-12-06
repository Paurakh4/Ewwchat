// ============================================
// Express.js Backend Proxy Example
// ============================================
// This is an alternative to Vercel serverless functions
// Use this if you prefer a traditional Node.js server
//
// Setup:
// 1. npm install express cors dotenv @clerk/backend
// 2. Create .env file with API keys (NO VITE_ prefix)
// 3. Run: node server-example/index.js
// ============================================

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'https://your-app.vercel.app'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Chat completion endpoint
app.post('/api/chat', async (req, res) => {
  try {
    // 1. Verify authentication
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);
    
    // Verify Clerk token (uncomment when ready)
    // const { verifyToken } = require('@clerk/backend');
    // const session = await verifyToken(token, {
    //   secretKey: process.env.CLERK_SECRET_KEY,
    // });
    // if (!session) {
    //   return res.status(401).json({ error: 'Invalid token' });
    // }

    // 2. Rate limiting check
    // TODO: Implement rate limiting using Redis or database
    // Example:
    // const rateLimit = await checkUserRateLimit(session.userId);
    // if (!rateLimit.allowed) {
    //   return res.status(429).json({ error: rateLimit.message });
    // }

    // 3. Validate request
    const { messages, model, stream } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

    if (messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is empty' });
    }

    // Validate total content length
    const totalLength = messages.reduce((sum, msg) => {
      if (typeof msg.content === 'string') {
        return sum + msg.content.length;
      } else if (Array.isArray(msg.content)) {
        return sum + msg.content.reduce((s, c) => s + (c.text?.length || 0), 0);
      }
      return sum;
    }, 0);

    if (totalLength > 100000) {
      return res.status(400).json({ error: 'Message content too long' });
    }

    // 4. Call OpenRouter API
    const apiKey = process.env.OPENROUTER_API_KEY;
    
    if (!apiKey) {
      console.error('OPENROUTER_API_KEY not configured');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': req.headers.origin || 'http://localhost:3000',
        'X-Title': 'EwwChat',
      },
      body: JSON.stringify({
        model: model || 'openai/gpt-3.5-turbo',
        messages,
        stream: stream || false,
      }),
    });

    if (!openRouterResponse.ok) {
      const errorData = await openRouterResponse.json().catch(() => ({}));
      console.error('OpenRouter API error:', errorData);
      return res.status(openRouterResponse.status).json({
        error: errorData.error?.message || 'API request failed',
      });
    }

    // Handle streaming vs. non-streaming responses
    if (stream) {
      // For streaming, pipe the response directly
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      
      if (openRouterResponse.body && typeof openRouterResponse.body.getReader === 'function') {
          const reader = openRouterResponse.body.getReader();
          const decoder = new TextDecoder();

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              
              const chunk = decoder.decode(value, { stream: true });
              res.write(chunk);
              if (typeof res.flush === 'function') res.flush();
            }
          } finally {
            res.end();
          }
      } else {
          // Fallback if body is a Node stream (unlikely with native fetch)
          // @ts-ignore
          openRouterResponse.body.pipe(res);
      }
    } else {
      // For regular responses, parse and return JSON
      const data = await openRouterResponse.json();
      
      // 5. Log usage (optional)
      // await logUsage({
      //   userId: session.userId,
      //   model,
      //   tokensUsed: data.usage?.total_tokens || 0,
      //   timestamp: new Date(),
      // });

      // 6. Increment user usage counter
      // await incrementUserUsage(session.userId);

      res.json(data);
    }

  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📝 Health check: http://localhost:${PORT}/health`);
  console.log(`💬 Chat endpoint: http://localhost:${PORT}/api/chat`);
  
  // Verify environment variables
  if (!process.env.OPENROUTER_API_KEY) {
    console.warn('⚠️  WARNING: OPENROUTER_API_KEY not set!');
  }
  if (!process.env.CLERK_SECRET_KEY) {
    console.warn('⚠️  WARNING: CLERK_SECRET_KEY not set!');
  }
});
