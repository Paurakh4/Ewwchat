-- ============================================
-- ROW LEVEL SECURITY (RLS) SETUP
-- ============================================
-- This file enables and configures Row Level Security
-- for all tables to prevent unauthorized access
--
-- Run this in Supabase SQL Editor after creating tables
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE available_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_usage ENABLE ROW LEVEL SECURITY;

-- ============================================
-- USERS TABLE POLICIES
-- ============================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT
  USING (clerk_id = auth.jwt() ->> 'sub');

-- Admins can view all users
CREATE POLICY "Admins can view all users" ON users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- Admins can update any user
CREATE POLICY "Admins can update users" ON users
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- Allow user creation (for sync from Clerk)
CREATE POLICY "Allow user creation" ON users
  FOR INSERT
  WITH CHECK (true);

-- ============================================
-- ADMIN_MODELS TABLE POLICIES
-- ============================================

-- Only admins can manage models
CREATE POLICY "Admins can manage all models" ON admin_models
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- ============================================
-- AVAILABLE_MODELS TABLE POLICIES
-- ============================================

-- Everyone can view available models
CREATE POLICY "Anyone can view available models" ON available_models
  FOR SELECT
  USING (true);

-- Only admins can manage available models
CREATE POLICY "Admins can manage available models" ON available_models
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- ============================================
-- AGENTS TABLE POLICIES
-- ============================================

-- Authenticated users can view enabled agents
CREATE POLICY "Users can view enabled agents" ON agents
  FOR SELECT
  USING (is_enabled = true OR
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- Only admins can manage agents
CREATE POLICY "Admins can manage agents" ON agents
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- ============================================
-- RATE_LIMITS TABLE POLICIES
-- ============================================

-- Authenticated users can view rate limits
CREATE POLICY "Authenticated users can view rate limits" ON rate_limits
  FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can modify rate limits
CREATE POLICY "Admins can modify rate limits" ON rate_limits
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- ============================================
-- USER_USAGE TABLE POLICIES
-- ============================================

-- Users can view only their own usage (via hashed ID)
-- Note: This is privacy-focused, so we can't easily match user_hash to clerk_id
-- For now, only admins can view usage stats
CREATE POLICY "Admins can view all usage" ON user_usage
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE clerk_id = auth.jwt() ->> 'sub'
      AND role = 'admin'
    )
  );

-- Allow inserting/updating usage (needed for rate limiting)
-- This should ideally be done via a service role or stored procedure
CREATE POLICY "Allow usage tracking" ON user_usage
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================
-- VERIFICATION
-- ============================================
-- To verify RLS is enabled, run:
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
-- All tables should show rowsecurity = true

-- To view all policies:
-- SELECT * FROM pg_policies WHERE schemaname = 'public';

-- ============================================
-- NOTES
-- ============================================
-- 1. These policies assume Clerk JWT tokens are being passed
-- 2. Adjust policies based on your specific requirements
-- 3. Test thoroughly before deploying to production
-- 4. Consider using service role keys for backend operations
-- 5. The user_usage policy allows all operations - this should
--    ideally be restricted to server-side operations only
