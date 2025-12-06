import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AdminModel, AvailableModel, Agent, RateLimits, User, UserUsage, DashboardStats } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Only create client if credentials are available
let supabase: SupabaseClient | null = null;

if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
}

export const isSupabaseConfigured = (): boolean => {
  return supabase !== null;
};

// Helper to get supabase client with null check
const getClient = (): SupabaseClient | null => supabase;

// ============================================
// Admin Models Management
// ============================================

// Cache for enabled models
let enabledModelsCache: AvailableModel[] | null = null;
let enabledModelsCacheTime = 0;
const ENABLED_MODELS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const getEnabledModels = async (forceRefresh = false): Promise<AvailableModel[]> => {
  const now = Date.now();
  if (!forceRefresh && enabledModelsCache && (now - enabledModelsCacheTime < ENABLED_MODELS_CACHE_TTL)) {
    return enabledModelsCache;
  }

  const client = getClient();
  if (!client) {
    console.error('No Supabase client available');
    return [];
  }
  
  console.log('Fetching enabled models from admin_models...');
  const { data, error } = await (client
    .from('admin_models')
    .select('*')
    .eq('is_enabled', true)
    .order('display_order', { ascending: true }) as any);
  
  console.log('getEnabledModels result:', { data, error });
  
  if (error) {
    console.error('Error fetching enabled models:', error);
    return [];
  }
  
  // Map admin_models to AvailableModel format
  const mappedModels = (data || []).map((model: any) => ({
    id: model.id,
    model_id: model.model_id,
    name: model.name,
    description: model.description,
    context_length: model.context_length,
    pricing_prompt: model.pricing_prompt,
    pricing_completion: model.pricing_completion,
    display_order: model.display_order || 0,
    created_at: model.created_at,
    updated_at: model.updated_at,
  }));

  // Update cache
  enabledModelsCache = mappedModels;
  enabledModelsCacheTime = Date.now();

  return mappedModels;
};

export const getAllAdminModels = async (): Promise<AdminModel[]> => {
  const client = getClient();
  if (!client) return [];
  
  const { data, error } = await (client
    .from('admin_models')
    .select('*')
    .order('name', { ascending: true }) as any);
  
  if (error) {
    console.error('Error fetching all admin models:', error);
    return [];
  }
  
  return data || [];
};

export const toggleModelStatus = async (modelId: string, isEnabled: boolean): Promise<boolean> => {
  // Invalidate cache
  enabledModelsCache = null;

  const client = getClient();
  if (!client) {
    console.error('No Supabase client available');
    return false;
  }
  
  console.log('Toggling model status:', modelId, 'to enabled:', isEnabled);
  
  // Update admin_models
  const { error: updateError } = await (client
    .from('admin_models')
    .update({ is_enabled: isEnabled, updated_at: new Date().toISOString() })
    .eq('model_id', modelId) as any);
  
  if (updateError) {
    console.error('Error updating admin model status:', updateError);
    return false;
  }
  
  console.log('Updated admin_models successfully');
  
  if (isEnabled) {
    // Fetch model data from admin_models
    const { data: modelData, error: fetchError } = await (client
      .from('admin_models')
      .select('*')
      .eq('model_id', modelId)
      .single() as any);
    
    if (fetchError || !modelData) {
      console.error('Error fetching model data:', fetchError, modelData);
      return false;
    }
    
    console.log('Fetched model data:', modelData);
    
    // Insert into available_models
    const { error: insertError } = await (client
      .from('available_models')
      .upsert({
        model_id: modelData.model_id,
        name: modelData.name,
        description: modelData.description,
        context_length: modelData.context_length,
        pricing_prompt: modelData.pricing_prompt,
        pricing_completion: modelData.pricing_completion,
        display_order: modelData.display_order || 0,
        updated_at: new Date().toISOString()
      }, { onConflict: 'model_id' }) as any);
    
    if (insertError) {
      console.error('Error inserting into available_models:', insertError);
      return false;
    }
    
    console.log('Inserted into available_models successfully');
  } else {
    // Delete from available_models
    const { error: deleteError } = await (client
      .from('available_models')
      .delete()
      .eq('model_id', modelId) as any);
    
    if (deleteError) {
      console.error('Error deleting from available_models:', deleteError);
      return false;
    }
    
    console.log('Deleted from available_models successfully');
  }
  
  return true;
};

export const upsertModel = async (model: Partial<AdminModel>): Promise<boolean> => {
  // Invalidate cache
  enabledModelsCache = null;

  const client = getClient();
  if (!client) return false;
  
  const { error } = await (client
    .from('admin_models')
    .upsert({
      ...model,
      updated_at: new Date().toISOString()
    }, { onConflict: 'model_id' }) as any);
  
  if (error) {
    console.error('Error upserting model:', error);
    return false;
  }
  
  return true;
};

export const bulkUpsertModels = async (models: Partial<AdminModel>[]): Promise<boolean> => {
  // Invalidate cache
  enabledModelsCache = null;

  const client = getClient();
  if (!client) return false;
  
  const modelsWithTimestamp = models.map(m => ({
    ...m,
    updated_at: new Date().toISOString()
  }));
  
  const { error } = await (client
    .from('admin_models')
    .upsert(modelsWithTimestamp, { onConflict: 'model_id' }) as any);
  
  if (error) {
    console.error('Error bulk upserting models:', error);
    return false;
  }
  
  return true;
};

// ============================================
// Agents Management
// ============================================

export const getAgents = async (): Promise<Agent[]> => {
  const client = getClient();
  if (!client) return [];
  
  const { data, error } = await (client
    .from('agents')
    .select('*')
    .order('created_at', { ascending: false }) as any);
  
  if (error) {
    console.error('Error fetching agents:', error);
    return [];
  }
  
  return data || [];
};

export const getEnabledAgents = async (): Promise<Agent[]> => {
  const client = getClient();
  if (!client) return [];
  
  const { data, error } = await (client
    .from('agents')
    .select('*')
    .eq('is_enabled', true)
    .order('name', { ascending: true }) as any);
  
  if (error) {
    console.error('Error fetching enabled agents:', error);
    return [];
  }
  
  return data || [];
};

export const createAgent = async (agent: Omit<Agent, 'id' | 'created_at' | 'updated_at'>): Promise<Agent | null> => {
  const client = getClient();
  if (!client) return null;
  
  const { data, error } = await (client
    .from('agents')
    .insert(agent)
    .select()
    .single() as any);
  
  if (error) {
    console.error('Error creating agent:', error);
    return null;
  }
  
  return data;
};

export const updateAgent = async (id: string, updates: Partial<Agent>): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;
  
  const { error } = await (client
    .from('agents')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id) as any);
  
  if (error) {
    console.error('Error updating agent:', error);
    return false;
  }
  
  return true;
};

export const deleteAgent = async (id: string): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;
  
  const { error } = await (client
    .from('agents')
    .delete()
    .eq('id', id) as any);
  
  if (error) {
    console.error('Error deleting agent:', error);
    return false;
  }
  
  return true;
};

// ============================================
// Rate Limits Management
// ============================================

export const getRateLimits = async (): Promise<RateLimits | null> => {
  const client = getClient();
  if (!client) return null;
  
  const { data, error } = await (client
    .from('rate_limits')
    .select('*')
    .single() as any);
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching rate limits:', error);
    return null;
  }
  
  return data;
};

export const updateRateLimits = async (limits: Partial<RateLimits>): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;
  
  // First check if rate_limits exists
  const existing = await getRateLimits();
  
  if (existing) {
    const { error } = await (client
      .from('rate_limits')
      .update({ ...limits, updated_at: new Date().toISOString() })
      .eq('id', existing.id) as any);
    
    if (error) {
      console.error('Error updating rate limits:', error);
      return false;
    }
  } else {
    const { error } = await (client
      .from('rate_limits')
      .insert({ ...limits }) as any);
    
    if (error) {
      console.error('Error creating rate limits:', error);
      return false;
    }
  }
  
  return true;
};

// ============================================
// User Usage Tracking (Privacy-focused)
// ============================================

// Hash user ID for privacy
export const hashUserId = async (userId: string): Promise<string> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(userId + (import.meta.env.VITE_USAGE_SALT || 'default-salt'));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export const getUserUsage = async (userId: string): Promise<UserUsage | null> => {
  const client = getClient();
  if (!client) return null;
  
  const hashedId = await hashUserId(userId);
  
  const { data, error } = await (client
    .from('user_usage')
    .select('*')
    .eq('user_hash', hashedId)
    .single() as any);
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user usage:', error);
    return null;
  }
  
  return data;
};

export const incrementUserUsage = async (userId: string): Promise<boolean> => {
  const client = getClient();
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
      updated_at: now.toISOString()
    };
    
    const { error } = await (client
      .from('user_usage')
      .update(updates)
      .eq('user_hash', hashedId) as any);
    
    if (error) {
      console.error('Error updating user usage:', error);
      return false;
    }
  } else {
    const { error } = await (client
      .from('user_usage')
      .insert({
        user_hash: hashedId,
        requests_this_hour: 1,
        requests_this_day: 1,
        requests_this_month: 1,
        current_hour: currentHour,
        current_day: currentDay,
        current_month: currentMonth
      }) as any);
    
    if (error) {
      console.error('Error creating user usage:', error);
      return false;
    }
  }
  
  return true;
};

export const checkRateLimits = async (userId: string): Promise<{ allowed: boolean; message?: string }> => {
  const client = getClient();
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

// ============================================
// Users Management
// ============================================

export const getUsers = async (): Promise<User[]> => {
  const client = getClient();
  if (!client) return [];
  
  const { data, error } = await (client
    .from('users')
    .select('*')
    .order('created_at', { ascending: false }) as any);
  
  if (error) {
    console.error('Error fetching users:', error);
    return [];
  }
  
  return data || [];
};

export const updateUserStatus = async (userId: string, status: 'active' | 'suspended' | 'banned'): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;
  
  const { error } = await (client
    .from('users')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('clerk_id', userId) as any);
  
  if (error) {
    console.error('Error updating user status:', error);
    return false;
  }
  
  return true;
};

export const updateUserRole = async (userId: string, role: 'user' | 'admin'): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;
  
  const { error } = await (client
    .from('users')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('clerk_id', userId) as any);
  
  if (error) {
    console.error('Error updating user role:', error);
    return false;
  }
  
  return true;
};

export const syncUser = async (clerkUser: { id: string; email: string; name: string; imageUrl?: string }): Promise<User | null> => {
  const client = getClient();
  if (!client) return null;
  
  // Check if user exists
  const { data: existing } = await (client
    .from('users')
    .select('*')
    .eq('clerk_id', clerkUser.id)
    .single() as any);
  
  if (existing) {
    // Update existing user
    const { data, error } = await (client
      .from('users')
      .update({
        email: clerkUser.email,
        name: clerkUser.name,
        avatar_url: clerkUser.imageUrl,
        updated_at: new Date().toISOString()
      })
      .eq('clerk_id', clerkUser.id)
      .select()
      .single() as any);
    
    if (error) {
      console.error('Error updating user:', error);
      return null;
    }
    
    return data;
  } else {
    // Create new user
    const { data, error } = await (client
      .from('users')
      .insert({
        clerk_id: clerkUser.id,
        email: clerkUser.email,
        name: clerkUser.name,
        avatar_url: clerkUser.imageUrl,
        role: 'user',
        status: 'active'
      })
      .select()
      .single() as any);
    
    if (error) {
      console.error('Error creating user:', error);
      return null;
    }
    
    return data;
  }
};

export const getUserByClerkId = async (clerkId: string): Promise<User | null> => {
  const client = getClient();
  if (!client) return null;
  
  const { data, error } = await (client
    .from('users')
    .select('*')
    .eq('clerk_id', clerkId)
    .single() as any);
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user:', error);
    return null;
  }
  
  return data;
};

// ============================================
// Dashboard Stats
// ============================================

export const getDashboardStats = async (): Promise<DashboardStats> => {
  const client = getClient();
  if (!client) {
    return {
      totalUsers: 0,
      activeModels: 0,
      totalAgents: 0,
      requestsToday: 0
    };
  }
  
  const [usersResult, modelsResult, agentsResult, usageResult] = await Promise.all([
    client.from('users').select('id', { count: 'exact', head: true }) as any,
    client.from('admin_models').select('id', { count: 'exact', head: true }).eq('is_enabled', true) as any,
    client.from('agents').select('id', { count: 'exact', head: true }) as any,
    client.from('user_usage').select('requests_this_day') as any
  ]);
  
  const today = new Date().toISOString().slice(0, 10);
  const requestsToday = (usageResult.data || [])
    .filter((u: any) => u.current_day === today)
    .reduce((sum: number, u: any) => sum + (u.requests_this_day || 0), 0);
  
  return {
    totalUsers: usersResult.count || 0,
    activeModels: modelsResult.count || 0,
    totalAgents: agentsResult.count || 0,
    requestsToday
  };
};

// ============================================
// Chat History Management
// ============================================

export const createChatSession = async (userId: string, model: string, title: string = 'New Chat'): Promise<string | null> => {
  const client = getClient();
  if (!client) return null;

  const { data, error } = await (client
    .from('chats')
    .insert({
      user_id: userId,
      model,
      title
    })
    .select('id')
    .single() as any);

  if (error) {
    console.error('Error creating chat session:', error);
    return null;
  }

  return data.id;
};

export const getChatSessions = async (userId: string): Promise<any[]> => {
  const client = getClient();
  if (!client) return [];

  const { data, error } = await (client
    .from('chats')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false }) as any);

  if (error) {
    console.error('Error fetching chat sessions:', error);
    return [];
  }

  return data || [];
};

export const getChatMessages = async (chatId: string): Promise<any[]> => {
  const client = getClient();
  if (!client) return [];

  const { data, error } = await (client
    .from('messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true }) as any);

  if (error) {
    console.error('Error fetching chat messages:', error);
    return [];
  }

  return data || [];
};

export const addMessage = async (
  chatId: string, 
  role: 'user' | 'assistant' | 'system', 
  content: string, 
  imageUrl?: string
): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;

  const { error } = await (client
    .from('messages')
    .insert({
      chat_id: chatId,
      role,
      content,
      image_url: imageUrl
    }) as any);

  if (error) {
    console.error('Error adding message:', error);
    return false;
  }

  // Update chat updated_at
  await (client
    .from('chats')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', chatId) as any);

  return true;
};

export const deleteChatSession = async (chatId: string): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;

  const { error } = await (client
    .from('chats')
    .delete()
    .eq('id', chatId) as any);

  if (error) {
    console.error('Error deleting chat session:', error);
    return false;
  }

  return true;
};

export const updateChatSessionTitle = async (chatId: string, title: string): Promise<boolean> => {
  const client = getClient();
  if (!client) return false;

  const { error } = await (client
    .from('chats')
    .update({ title, updated_at: new Date().toISOString() })
    .eq('id', chatId) as any);

  if (error) {
    console.error('Error updating chat title:', error);
    return false;
  }

  return true;
};

export { supabase };
