import React, { useState } from 'react';
import { SaveIcon, AlertIcon, XIcon, CheckIcon } from './AdminIcons';

const Settings: React.FC = () => {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // These would be fetched from backend in production
  const [settings, setSettings] = useState({
    siteName: 'EwwChat',
    siteDescription: 'AI-powered chat application',
    allowGuestAccess: true,
    requireEmailVerification: false,
    maintenanceMode: false,
    debugMode: false,
  });

  const handleSave = () => {
    // In production, this would save to backend
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const settingsSections = [
    {
      title: 'General Settings',
      description: 'Basic application configuration',
      settings: [
        {
          key: 'siteName',
          label: 'Site Name',
          type: 'text',
          description: 'The name displayed in the header',
        },
        {
          key: 'siteDescription',
          label: 'Site Description',
          type: 'text',
          description: 'Brief description for SEO and metadata',
        },
      ],
    },
    {
      title: 'Access Control',
      description: 'Control who can access the application',
      settings: [
        {
          key: 'allowGuestAccess',
          label: 'Allow Guest Access',
          type: 'toggle',
          description: 'Allow users to use the app without signing in',
        },
        {
          key: 'requireEmailVerification',
          label: 'Require Email Verification',
          type: 'toggle',
          description: 'Users must verify their email before accessing',
        },
      ],
    },
    {
      title: 'System',
      description: 'System-level configuration',
      settings: [
        {
          key: 'maintenanceMode',
          label: 'Maintenance Mode',
          type: 'toggle',
          description: 'Show maintenance page to all non-admin users',
        },
        {
          key: 'debugMode',
          label: 'Debug Mode',
          type: 'toggle',
          description: 'Enable verbose logging (not recommended for production)',
        },
      ],
    },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 mt-1">Configure your EwwChat instance</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400">
          <AlertIcon className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto hover:text-red-300"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success State */}
      {success && (
        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-3 text-green-400">
          <CheckIcon className="w-5 h-5" />
          <span>Settings saved successfully!</span>
        </div>
      )}

      {/* Settings Sections */}
      <div className="space-y-6">
        {settingsSections.map((section) => (
          <div
            key={section.title}
            className="bg-[#1e1e1e] border border-white/10 rounded-xl p-6"
          >
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-white">{section.title}</h2>
              <p className="text-sm text-gray-400 mt-1">{section.description}</p>
            </div>

            <div className="space-y-6">
              {section.settings.map((setting) => (
                <div
                  key={setting.key}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-white">
                      {setting.label}
                    </label>
                    <p className="text-xs text-gray-400 mt-0.5">{setting.description}</p>
                  </div>
                  {setting.type === 'text' ? (
                    <input
                      type="text"
                      value={settings[setting.key as keyof typeof settings] as string}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, [setting.key]: e.target.value }))
                      }
                      className="w-full sm:w-64 px-3 py-2 bg-[#121212] border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  ) : (
                    <button
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          [setting.key]: !prev[setting.key as keyof typeof settings],
                        }))
                      }
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        settings[setting.key as keyof typeof settings]
                          ? 'bg-green-500'
                          : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                          settings[setting.key as keyof typeof settings] ? 'left-7' : 'left-1'
                        }`}
                      />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Environment Variables Info */}
      <div className="mt-6 bg-[#1e1e1e] border border-white/10 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Environment Variables</h2>
        <p className="text-sm text-gray-400 mb-4">
          The following environment variables should be configured in your <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">.env</code> file:
        </p>
        <div className="bg-[#121212] rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <div className="text-gray-400"># Supabase</div>
          <div className="text-green-400">VITE_SUPABASE_URL=your_supabase_url</div>
          <div className="text-green-400">VITE_SUPABASE_ANON_KEY=your_supabase_anon_key</div>
          <div className="text-gray-400 mt-3"># Clerk Authentication</div>
          <div className="text-green-400">VITE_CLERK_PUBLISHABLE_KEY=your_clerk_key</div>
          <div className="text-gray-400 mt-3"># OpenRouter API</div>
          <div className="text-green-400">VITE_OPENROUTER_API_KEY=your_openrouter_key</div>
          <div className="text-gray-400 mt-3"># Rate Limits (defaults)</div>
          <div className="text-green-400">VITE_RATE_LIMIT_HOURLY=100</div>
          <div className="text-green-400">VITE_RATE_LIMIT_DAILY=1000</div>
          <div className="text-green-400">VITE_RATE_LIMIT_MONTHLY=10000</div>
          <div className="text-gray-400 mt-3"># Privacy</div>
          <div className="text-green-400">VITE_USER_HASH_SALT=your_random_salt</div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end mt-6">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
        >
          <SaveIcon className="w-5 h-5" />
          Save Settings
        </button>
      </div>
    </div>
  );
};

export default Settings;
