// ============================================
// Express.js Backend Proxy Example (ES Module)
// ============================================
// This is an alternative to Vercel serverless functions
// Use this if you prefer a traditional Node.js server
//
// Setup:
// 1. npm install express cors dotenv @clerk/backend
// 2. Create .env file with API keys (NO VITE_ prefix)
// 3. Run: node server-example/index-esm.js
// ============================================

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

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
    // 1. Verify authentication (optional - can skip for development)
    const authHeader = req.headers.authorization;
    console.log(`🔐 Auth header: ${authHeader ? 'present' : 'missing'}`);
    
    // For development: allow requests without auth
    // In production, uncomment the auth check below:
    // if (!authHeader?.startsWith('Bearer ')) {
    //   return res.status(401).json({ error: 'Unauthorized' });
    // }

    // 2. Validate request
    const { messages, model, stream } = req.body;
    console.log(`✅ Request body validated. Model: ${model}, Messages: ${messages?.length || 0}`);
    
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

    // 3. Call OpenRouter API
    const apiKey = process.env.OPENROUTER_API_KEY;
    
    if (!apiKey) {
      console.error('OPENROUTER_API_KEY not configured');
      return res.status(500).json({ error: 'Server configuration error: missing OPENROUTER_API_KEY' });
    }

    console.log(`📨 Processing chat request for model: ${model}`);
    console.log(`💾 API Key: ${apiKey ? apiKey.substring(0, 10) + '...' : 'MISSING'}`);

    const requestBody = {
      model: model || 'openai/gpt-3.5-turbo',
      messages,
      stream: stream || false,
    };

    console.log(`📤 OpenRouter request body:`, JSON.stringify(requestBody, null, 2));

    const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': req.headers.origin || 'http://localhost:3000',
        'X-Title': 'EwwChat',
      },
      body: JSON.stringify(requestBody),
    });

    if (!openRouterResponse.ok) {
      const errorText = await openRouterResponse.text();
      console.error(`❌ OpenRouter API error (${openRouterResponse.status}):`, errorText);
      
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        errorData = { error: { message: errorText } };
      }
      
      console.error(`📋 Error details:`, errorData);
      
      return res.status(openRouterResponse.status).json({
        error: errorData.error?.message || 'API request failed',
        details: errorData,
      });
    }
    
    console.log(`✅ OpenRouter response successful`);

    // Handle streaming vs. non-streaming responses
    if (stream) {
      // For streaming, pipe the response directly
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      
      const reader = openRouterResponse.body.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          res.write(chunk);
          // Flush if possible (for some environments)
          if (typeof res.flush === 'function') {
            res.flush();
          }
        }
      } finally {
        res.end();
      }
    } else {
      // For regular responses, parse and return JSON
      const data = await openRouterResponse.json();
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

// Models endpoint
app.get('/api/models', async (req, res) => {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    
    if (!apiKey) {
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return res.status(response.status).json({
        error: errorData.error?.message || 'Failed to fetch models',
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Models endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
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
  console.log(`📊 Models endpoint: http://localhost:${PORT}/api/models`);
  
  // Verify environment variables
  if (!process.env.OPENROUTER_API_KEY) {
    console.warn('⚠️  WARNING: OPENROUTER_API_KEY not set!');
  }
});
