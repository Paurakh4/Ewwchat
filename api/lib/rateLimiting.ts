// Server-side rate limiting utilities
// This file runs on Vercel serverless functions (Node.js environment)

import { createClient } from '@supabase/supabase-js';

interface RateLimits {
  id: string;
  requests_per_hour: number;
  requests_per_day: number;
  requests_per_month: number;
  is_enabled: boolean;
}

interface UserUsage {
  user_hash: string;
  requests_this_hour: number;
  requests_this_day: number;
  requests_this_month: number;
  current_hour: string;
  current_day: string;
  current_month: string;
}

// Server-side hash function using Node.js crypto
const hashUserId = async (userId: string): Promise<string> => {
  const crypto = await import('crypto');
  const salt = process.env.USAGE_SALT || 'default-salt';
  const hash = crypto.createHash('sha256');
  hash.update(userId + salt);
  return hash.digest('hex');
};

const getSupabaseClient = () => {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    return null;
  }
  
  return createClient(supabaseUrl, supabaseKey);
};

const getRateLimits = async (): Promise<RateLimits | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  
  const { data, error } = await client
    .from('rate_limits')
    .select('*')
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching rate limits:', error);
    return null;
  }
  
  return data;
};

const getUserUsage = async (userId: string): Promise<UserUsage | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  
  const hashedId = await hashUserId(userId);
  
  const { data, error } = await client
    .from('user_usage')
    .select('*')
    .eq('user_hash', hashedId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user usage:', error);
    return null;
  }
  
  return data;
};

export const checkRateLimits = async (userId: string): Promise<{ allowed: boolean; message?: string }> => {
  const client = getSupabaseClient();
  if (!client) return { allowed: true }; // Allow if Supabase not configured
  
  const [usage, limits] = await Promise.all([
    getUserUsage(userId),
    getRateLimits()
  ]);
  
  if (!limits || !limits.is_enabled) {
    return { allowed: true };
  }
  
  if (!usage) {
    return { allowed: true };
  }
  
  const now = new Date();
  const currentHour = now.toISOString().slice(0, 13) + ':00:00';
  const currentDay = now.toISOString().slice(0, 10);
  const currentMonth = now.toISOString().slice(0, 7);
  
  // Check hourly limit
  if (usage.current_hour === currentHour && usage.requests_this_hour >= limits.requests_per_hour) {
    return { allowed: false, message: `Hourly limit reached (${limits.requests_per_hour} requests/hour)` };
  }
  
  // Check daily limit
  if (usage.current_day === currentDay && usage.requests_this_day >= limits.requests_per_day) {
    return { allowed: false, message: `Daily limit reached (${limits.requests_per_day} requests/day)` };
  }
  
  // Check monthly limit
  if (usage.current_month === currentMonth && usage.requests_this_month >= limits.requests_per_month) {
    return { allowed: false, message: `Monthly limit reached (${limits.requests_per_month} requests/month)` };
  }
  
  return { allowed: true };
};

export const incrementUserUsage = async (userId: string): Promise<boolean> => {
  const client = getSupabaseClient();
  if (!client) return false;
  
  const hashedId = await hashUserId(userId);
  const now = new Date();
  const currentHour = now.toISOString().slice(0, 13) + ':00:00';
  const currentDay = now.toISOString().slice(0, 10);
  const currentMonth = now.toISOString().slice(0, 7);
  
  // Get existing usage
  const existing = await getUserUsage(userId);
  
  if (existing) {
    const updates: Partial<UserUsage> = {
      requests_this_hour: existing.current_hour === currentHour ? existing.requests_this_hour + 1 : 1,
      requests_this_day: existing.current_day === currentDay ? existing.requests_this_day + 1 : 1,
      requests_this_month: existing.current_month === currentMonth ? existing.requests_this_month + 1 : 1,
      current_hour: currentHour,
      current_day: currentDay,
      current_month: currentMonth,
    };
    
    const { error } = await client
      .from('user_usage')
      .update(updates)
      .eq('user_hash', hashedId);
    
    if (error) {
      console.error('Error updating user usage:', error);
      return false;
    }
  } else {
    const { error } = await client
      .from('user_usage')
      .insert({
        user_hash: hashedId,
        requests_this_hour: 1,
        requests_this_day: 1,
        requests_this_month: 1,
        current_hour: currentHour,
        current_day: currentDay,
        current_month: currentMonth
      });
    
    if (error) {
      console.error('Error creating user usage:', error);
      return false;
    }
  }
  
  return true;
};
