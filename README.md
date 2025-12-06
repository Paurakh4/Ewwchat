# EwwChat - AI Chat Application

A modern AI chat application with admin dashboard for managing models, agents, and users.

## ⚠️ SECURITY NOTICE - READ BEFORE DEPLOYING

**🔴 CRITICAL: This application has a vulnerable architecture for production use!**

### Current Security Issues:

1. **API Keys Exposed in Browser**: All `VITE_` prefixed environment variables are embedded in the client-side JavaScript bundle and can be extracted by anyone using browser DevTools
2. **Client-Side API Calls**: OpenRouter API calls are made directly from the browser (`dangerouslyAllowBrowser: true`)
3. **No Backend Protection**: API keys and rate limiting can be bypassed by malicious users

### ✅ Safe For:
- Local development
- Learning/educational purposes
- Personal projects (non-production)

### 🚫 NOT Safe For:
- Production deployments
- Public websites
- Applications with untrusted users

### 🛡️ Production Recommendations:

To deploy this securely, you MUST:

1. **Create a Backend API**:
   - Use Node.js/Express, Vercel Serverless Functions, or similar
   - Move all API keys to server-side environment variables (remove `VITE_` prefix)
   - Proxy all OpenRouter requests through your backend

2. **Implement Server-Side Security**:
   - Server-side authentication with Clerk
   - Server-side rate limiting
   - Request validation and sanitization
   - API key rotation strategy

3. **Enable Supabase RLS**:
   ```sql
   ALTER TABLE users ENABLE ROW LEVEL SECURITY;
   ALTER TABLE admin_models ENABLE ROW LEVEL SECURITY;
   -- Apply to all tables
   ```

4. **Review Admin Access**: Set admin role via Clerk Dashboard → User → Public Metadata → `{"role": "admin"}`

---

## Features

- 🤖 **Multiple AI Models** - Support for OpenRouter models (GPT-4, Claude, Gemini, etc.)
- 👤 **Custom Agents** - Create AI agents with custom system prompts
- 📊 **Admin Dashboard** - Full control panel for managing the application
- 🔒 **Rate Limiting** - Privacy-focused usage tracking
- 👥 **User Management** - Manage users, roles, and permissions
- 🎨 **Dark Theme** - Beautiful dark mode interface

## Run Locally

**Prerequisites:** Node.js 18+

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure:
   ```bash
   cp .env.example .env
   ```

3. Add your API keys to `.env`:
   ```env
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   VITE_OPENROUTER_API_KEY=sk-or-v1-...
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

4. Run the app:
   ```bash
   npm run dev
   ```

## Admin Dashboard

Access the admin dashboard at `/admin` to:

- **Models** - Sync and manage AI models from OpenRouter
- **Agents** - Create custom AI agents with system prompts
- **Rate Limits** - Configure hourly/daily/monthly limits
- **Users** - View and manage user accounts
- **Settings** - Configure application settings

## Database Setup (Supabase)

1. Create a new Supabase project at [supabase.com](https://supabase.com)

2. Run the schema in `supabase/schema.sql` in the SQL Editor

3. Add your Supabase URL and anon key to `.env`

## Environment Variables

| Variable | Description |
|----------|-------------|
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk authentication key |
| `VITE_OPENROUTER_API_KEY` | OpenRouter API key |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `VITE_RATE_LIMIT_HOURLY` | Default hourly limit (100) |
| `VITE_RATE_LIMIT_DAILY` | Default daily limit (1000) |
| `VITE_RATE_LIMIT_MONTHLY` | Default monthly limit (10000) |
| `VITE_USER_HASH_SALT` | Salt for privacy-focused user ID hashing |
