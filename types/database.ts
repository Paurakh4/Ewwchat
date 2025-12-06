export interface Database {
  public: {
    Tables: {
      admin_models: {
        Row: {
          id: string;
          model_id: string;
          name: string;
          description: string | null;
          context_length: number | null;
          pricing_prompt: number | null;
          pricing_completion: number | null;
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          model_id: string;
          name: string;
          description?: string | null;
          context_length?: number | null;
          pricing_prompt?: number | null;
          pricing_completion?: number | null;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          model_id?: string;
          name?: string;
          description?: string | null;
          context_length?: number | null;
          pricing_prompt?: number | null;
          pricing_completion?: number | null;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      available_models: {
        Row: {
          id: string;
          model_id: string;
          name: string;
          description: string | null;
          context_length: number | null;
          pricing_prompt: number | null;
          pricing_completion: number | null;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          model_id: string;
          name: string;
          description?: string | null;
          context_length?: number | null;
          pricing_prompt?: number | null;
          pricing_completion?: number | null;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          model_id?: string;
          name?: string;
          description?: string | null;
          context_length?: number | null;
          pricing_prompt?: number | null;
          pricing_completion?: number | null;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      agents: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          system_prompt: string;
          model_id: string;
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          system_prompt: string;
          model_id: string;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          system_prompt?: string;
          model_id?: string;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      rate_limits: {
        Row: {
          id: string;
          hourly_limit: number;
          daily_limit: number;
          monthly_limit: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          hourly_limit: number;
          daily_limit: number;
          monthly_limit: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          hourly_limit?: number;
          daily_limit?: number;
          monthly_limit?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      user_usage: {
        Row: {
          id: string;
          user_id_hash: string;
          hourly_count: number;
          daily_count: number;
          monthly_count: number;
          total_count: number;
          hour_start: string;
          day_start: string;
          month_start: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id_hash: string;
          hourly_count?: number;
          daily_count?: number;
          monthly_count?: number;
          total_count?: number;
          hour_start?: string;
          day_start?: string;
          month_start?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id_hash?: string;
          hourly_count?: number;
          daily_count?: number;
          monthly_count?: number;
          total_count?: number;
          hour_start?: string;
          day_start?: string;
          month_start?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      users: {
        Row: {
          id: string;
          clerk_id: string;
          email: string | null;
          first_name: string | null;
          last_name: string | null;
          avatar_url: string | null;
          user_id_hash: string;
          role: 'user' | 'admin';
          status: 'active' | 'suspended' | 'banned';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clerk_id: string;
          email?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          avatar_url?: string | null;
          user_id_hash: string;
          role?: 'user' | 'admin';
          status?: 'active' | 'suspended' | 'banned';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clerk_id?: string;
          email?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          avatar_url?: string | null;
          user_id_hash?: string;
          role?: 'user' | 'admin';
          status?: 'active' | 'suspended' | 'banned';
          created_at?: string;
          updated_at?: string;
        };
      };
      chats: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          model: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          model: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          model?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      messages: {
        Row: {
          id: string;
          chat_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          image_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          chat_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          image_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          chat_id?: string;
          role?: 'user' | 'assistant' | 'system';
          content?: string;
          image_url?: string | null;
          created_at?: string;
        };
      };
    };
  };
}

// OpenRouter model from API
export interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
  top_provider?: {
    context_length?: number;
    max_completion_tokens?: number;
  };
}

// Admin model for UI
export interface AdminModel {
  id: string;
  model_id: string;
  name: string;
  description: string | null;
  context_length: number | null;
  pricing_prompt: number | null;
  pricing_completion: number | null;
  display_order: number;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// Available model for users
export interface AvailableModel {
  id: string;
  model_id: string;
  name: string;
  description: string | null;
  context_length: number | null;
  pricing_prompt: number | null;
  pricing_completion: number | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

// Agent type
export interface Agent {
  id: string;
  name: string;
  description: string | null;
  system_prompt: string;
  model_id: string;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// Rate limits type
export interface RateLimits {
  id: string;
  hourly_limit: number;
  daily_limit: number;
  monthly_limit: number;
  is_enabled: boolean;
  requests_per_hour: number;
  requests_per_day: number;
  requests_per_month: number;
  created_at: string;
  updated_at: string;
}

// User type
export interface User {
  id: string;
  clerk_id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  user_id_hash: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended' | 'banned';
  created_at: string;
  updated_at: string;
  user_usage?: UserUsage[];
}

// User usage type
export interface UserUsage {
  id: string;
  user_id_hash: string;
  hourly_count: number;
  daily_count: number;
  monthly_count: number;
  total_count: number;
  hour_start: string;
  day_start: string;
  month_start: string;
  current_hour: string;
  current_day: string;
  current_month: string;
  requests_this_hour: number;
  requests_this_day: number;
  requests_this_month: number;
  created_at: string;
  updated_at: string;
}

// Dashboard stats
export interface DashboardStats {
  totalUsers: number;
  activeUsers?: number;
  totalModels?: number;
  enabledModels?: number;
  totalAgents: number;
  totalRequests?: number;
  activeModels: number;
  requestsToday: number;
}
