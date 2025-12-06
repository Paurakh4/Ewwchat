-- EwwChat Admin Dashboard Database Schema
-- Run this SQL in your Supabase SQL Editor

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if you want a fresh start (CAREFUL - this deletes data!)
-- DROP TABLE IF EXISTS admin_models CASCADE;
-- DROP TABLE IF EXISTS agents CASCADE;
-- DROP TABLE IF EXISTS rate_limits CASCADE;
-- DROP TABLE IF EXISTS user_usage CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;

-- Admin Models Table
-- Stores AI models from OpenRouter with enable/disable functionality
CREATE TABLE IF NOT EXISTS admin_models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    context_length INTEGER,
    pricing_prompt DECIMAL(20, 10),
    pricing_completion DECIMAL(20, 10),
    is_enabled BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_admin_models_enabled ON admin_models(is_enabled);
CREATE INDEX IF NOT EXISTS idx_admin_models_model_id ON admin_models(model_id);

-- Available Models Table
-- Stores only enabled models for user access
CREATE TABLE IF NOT EXISTS available_models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    context_length INTEGER,
    pricing_prompt DECIMAL(20, 10),
    pricing_completion DECIMAL(20, 10),
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_available_models_model_id ON available_models(model_id);

-- Custom Agents Table
-- Stores custom AI agents with system prompts
CREATE TABLE IF NOT EXISTS agents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    system_prompt TEXT NOT NULL,
    model_id TEXT NOT NULL,
    is_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_agents_enabled ON agents(is_enabled);

-- Rate Limits Table
-- Stores global rate limit configuration
CREATE TABLE IF NOT EXISTS rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hourly_limit INTEGER NOT NULL DEFAULT 100,
    daily_limit INTEGER NOT NULL DEFAULT 1000,
    monthly_limit INTEGER NOT NULL DEFAULT 10000,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default rate limits
INSERT INTO rate_limits (hourly_limit, daily_limit, monthly_limit)
VALUES (100, 1000, 10000)
ON CONFLICT DO NOTHING;

-- User Usage Table
-- Tracks usage per user with privacy-focused hashed IDs
CREATE TABLE IF NOT EXISTS user_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id_hash TEXT UNIQUE NOT NULL,
    hourly_count INTEGER DEFAULT 0,
    daily_count INTEGER DEFAULT 0,
    monthly_count INTEGER DEFAULT 0,
    total_count INTEGER DEFAULT 0,
    hour_start TIMESTAMPTZ,
    day_start TIMESTAMPTZ,
    month_start TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_user_usage_hash ON user_usage(user_id_hash);

-- Users Table
-- Synced from Clerk for user management
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clerk_id TEXT UNIQUE NOT NULL,
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    avatar_url TEXT,
    user_id_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_hash ON users(user_id_hash);

-- Row Level Security (RLS) Policies
-- Enable RLS on all tables
ALTER TABLE admin_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE available_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can read all models" ON admin_models;
DROP POLICY IF EXISTS "Authenticated users can read all models" ON admin_models;
DROP POLICY IF EXISTS "Authenticated users can manage models" ON admin_models;
DROP POLICY IF EXISTS "Public can read all models" ON admin_models;
DROP POLICY IF EXISTS "Public can manage models" ON admin_models;

DROP POLICY IF EXISTS "Public can read available models" ON available_models;
DROP POLICY IF EXISTS "Public can manage available models" ON available_models;

DROP POLICY IF EXISTS "Anyone can read enabled agents" ON agents;
DROP POLICY IF EXISTS "Authenticated users can read all agents" ON agents;
DROP POLICY IF EXISTS "Authenticated users can manage agents" ON agents;
DROP POLICY IF EXISTS "Public can read agents" ON agents;
DROP POLICY IF EXISTS "Public can manage agents" ON agents;

DROP POLICY IF EXISTS "Anyone can read rate limits" ON rate_limits;
DROP POLICY IF EXISTS "Authenticated users can manage rate limits" ON rate_limits;
DROP POLICY IF EXISTS "Public can read rate limits" ON rate_limits;
DROP POLICY IF EXISTS "Public can manage rate limits" ON rate_limits;

DROP POLICY IF EXISTS "Users can read own usage" ON user_usage;
DROP POLICY IF EXISTS "Anyone can manage usage" ON user_usage;
DROP POLICY IF EXISTS "Public can manage usage" ON user_usage;

DROP POLICY IF EXISTS "Authenticated users can read users" ON users;
DROP POLICY IF EXISTS "Authenticated users can manage users" ON users;
DROP POLICY IF EXISTS "Public can insert users" ON users;
DROP POLICY IF EXISTS "Public can manage users" ON users;

-- Admin Models Policies (PERMISSIVE for development)
CREATE POLICY "Public can read all models" ON admin_models
    FOR SELECT USING (true);

CREATE POLICY "Public can manage models" ON admin_models
    FOR ALL USING (true) WITH CHECK (true);

-- Available Models Policies (PERMISSIVE for development)
CREATE POLICY "Public can read available models" ON available_models
    FOR SELECT USING (true);

CREATE POLICY "Public can manage available models" ON available_models
    FOR ALL USING (true) WITH CHECK (true);

-- Agents Policies (PERMISSIVE for development)
CREATE POLICY "Public can read agents" ON agents
    FOR SELECT USING (true);

CREATE POLICY "Public can manage agents" ON agents
    FOR ALL USING (true) WITH CHECK (true);

-- Rate Limits Policies (PERMISSIVE for development)
CREATE POLICY "Public can read rate limits" ON rate_limits
    FOR SELECT USING (true);

CREATE POLICY "Public can manage rate limits" ON rate_limits
    FOR ALL USING (true) WITH CHECK (true);

-- User Usage Policies (PERMISSIVE for development)
CREATE POLICY "Public can manage usage" ON user_usage
    FOR ALL USING (true) WITH CHECK (true);

-- Users Policies (PERMISSIVE for development)
CREATE POLICY "Public can manage users" ON users
    FOR ALL USING (true) WITH CHECK (true);

-- Functions for auto-updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for auto-updating timestamps
DROP TRIGGER IF EXISTS update_admin_models_timestamp ON admin_models;
CREATE TRIGGER update_admin_models_timestamp
    BEFORE UPDATE ON admin_models
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_available_models_timestamp ON available_models;
CREATE TRIGGER update_available_models_timestamp
    BEFORE UPDATE ON available_models
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_agents_timestamp ON agents;
CREATE TRIGGER update_agents_timestamp
    BEFORE UPDATE ON agents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_rate_limits_timestamp ON rate_limits;
CREATE TRIGGER update_rate_limits_timestamp
    BEFORE UPDATE ON rate_limits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_user_usage_timestamp ON user_usage;
CREATE TRIGGER update_user_usage_timestamp
    BEFORE UPDATE ON user_usage
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_users_timestamp ON users;
CREATE TRIGGER update_users_timestamp
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- IMPORTANT: After creating tables, you need to grant permissions
GRANT ALL ON admin_models TO anon, authenticated;
GRANT ALL ON available_models TO anon, authenticated;
GRANT ALL ON agents TO anon, authenticated;
GRANT ALL ON rate_limits TO anon, authenticated;
GRANT ALL ON user_usage TO anon, authenticated;
GRANT ALL ON users TO anon, authenticated;

-- Grant usage on sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
