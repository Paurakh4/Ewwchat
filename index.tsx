import React from 'react';
import ReactDOM from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { dark } from '@clerk/themes';
import App from './App';
import { validateEnvironment, checkSecurityWarnings } from './services/envValidation';
import {
  AdminLayout,
  Dashboard,
  ModelsManager,
  AgentsManager,
  RateLimitsManager,
  UsersManager,
  Settings,
} from './components/admin';

// Validate environment before initializing app
try {
  validateEnvironment();
  checkSecurityWarnings();
} catch (error) {
  console.error('Environment validation failed:', error);
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const getPublishableKey = () => {
  // 1. Try Vite's import.meta.env
  if (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env.VITE_CLERK_PUBLISHABLE_KEY) {
    return (import.meta as any).env.VITE_CLERK_PUBLISHABLE_KEY;
  }
  
  // 2. Try process.env (statically for bundler replacement)
  try {
    if (typeof process !== 'undefined' && process.env) {
      return process.env.VITE_CLERK_PUBLISHABLE_KEY;
    }
  } catch (e) {
    // Ignore reference errors if process is not defined
  }
  
  return undefined;
};

const PUBLISHABLE_KEY = getPublishableKey();

const root = ReactDOM.createRoot(rootElement);

if (!PUBLISHABLE_KEY) {
  root.render(
    <div style={{ 
      height: '100vh', 
      width: '100vw', 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#121212', 
      color: '#e5e7eb',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      padding: '2rem',
      boxSizing: 'border-box',
      textAlign: 'center'
    }}>
      <div style={{ maxWidth: '500px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem', color: '#fff' }}>Missing Configuration</h1>
        <p style={{ marginBottom: '1.5rem', color: '#9ca3af', lineHeight: '1.6' }}>
          The application requires a Clerk Publishable Key to run.
        </p>
        <div style={{ 
          backgroundColor: '#1e1e1e', 
          padding: '1.25rem', 
          borderRadius: '0.5rem', 
          border: '1px solid #333',
          textAlign: 'left',
          overflowX: 'auto',
          marginBottom: '1.5rem'
        }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.5rem' }}>.env</div>
          <code style={{ fontFamily: 'monospace', color: '#a5b4fc', fontSize: '0.9rem' }}>
            VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
          </code>
        </div>
        <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
          Add this key to your environment variables to continue.
        </p>
      </div>
    </div>
  );
} else {
  root.render(
    <React.StrictMode>
      <ClerkProvider 
        publishableKey={PUBLISHABLE_KEY} 
        afterSignOutUrl="/"
        appearance={{
          baseTheme: dark,
          variables: {
            colorInputText: '#000000',
            colorInputBackground: '#ffffff',
            colorText: '#ffffff',
            colorBackground: '#1e1e1e'
          },
          elements: {
            input: {
              color: '#000000 !important',
              backgroundColor: '#ffffff !important',
              border: '1px solid #333333'
            },
            card: {
              backgroundColor: '#1e1e1e',
              borderColor: '#333333',
              color: '#ffffff'
            },
            headerTitle: {
              color: '#ffffff'
            },
            headerSubtitle: {
              color: '#cccccc'
            }
          }
        }}
      >
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="models" element={<ModelsManager />} />
              <Route path="agents" element={<AgentsManager />} />
              <Route path="limits" element={<RateLimitsManager />} />
              <Route path="users" element={<UsersManager />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ClerkProvider>
    </React.StrictMode>
  );
}