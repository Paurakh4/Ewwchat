/**
 * Environment Variable Validation
 * Ensures critical configuration is present and warns about security issues
 */

export interface EnvConfig {
  openRouterApiKey: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  clerkPublishableKey: string;
}

class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvValidationError';
  }
}

/**
 * Validates that all required environment variables are present
 * @throws {EnvValidationError} if critical variables are missing
 */
export const validateEnvironment = (): EnvConfig => {
  const errors: string[] = [];
  
  // Check for required variables
  const openRouterApiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

  if (!openRouterApiKey) {
    errors.push('VITE_OPENROUTER_API_KEY is not set');
  } else if (openRouterApiKey.includes('your_openrouter') || openRouterApiKey === 'PLACEHOLDER_API_KEY') {
    errors.push('VITE_OPENROUTER_API_KEY is not configured with a real API key');
  }

  if (!supabaseUrl) {
    errors.push('VITE_SUPABASE_URL is not set');
  } else if (!supabaseUrl.startsWith('https://')) {
    errors.push('VITE_SUPABASE_URL must be a valid HTTPS URL');
  }

  if (!supabaseAnonKey) {
    errors.push('VITE_SUPABASE_ANON_KEY is not set');
  }

  if (!clerkPublishableKey) {
    errors.push('VITE_CLERK_PUBLISHABLE_KEY is not set');
  } else if (clerkPublishableKey.includes('your_clerk')) {
    errors.push('VITE_CLERK_PUBLISHABLE_KEY is not configured with a real key');
  }

  if (errors.length > 0) {
    throw new EnvValidationError(
      `Environment validation failed:\n${errors.map(e => `  - ${e}`).join('\n')}\n\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }

  return {
    openRouterApiKey,
    supabaseUrl,
    supabaseAnonKey,
    clerkPublishableKey,
  };
};

/**
 * Display security warnings in development mode
 */
export const checkSecurityWarnings = (): void => {
  if (import.meta.env.DEV) {
    console.warn(
      '%c⚠️ SECURITY WARNING',
      'color: #ff6b6b; font-size: 16px; font-weight: bold;',
      '\n\n' +
      '🔴 CRITICAL: Your API keys are exposed in the browser!\n\n' +
      'Current architecture issues:\n' +
      '1. VITE_ prefixed variables are embedded in client-side JavaScript\n' +
      '2. Anyone can extract your OpenRouter API key from the compiled bundle\n' +
      '3. API calls are made directly from the browser (dangerouslyAllowBrowser)\n\n' +
      'RECOMMENDED SOLUTION:\n' +
      '• Create a backend API (Node.js/Express or Serverless)\n' +
      '• Move API keys to server-side environment variables\n' +
      '• Proxy all OpenRouter requests through your backend\n' +
      '• Implement server-side rate limiting and authentication\n\n' +
      'For production use, this architecture is NOT SECURE.\n'
    );
  }
};

/**
 * Check if running in a potentially insecure environment
 */
export const isInsecureEnvironment = (): boolean => {
  // Check if API key is directly accessible in browser
  const hasClientSideApiKey = !!import.meta.env.VITE_OPENROUTER_API_KEY;
  return hasClientSideApiKey;
};
