import React, { useState, useEffect } from 'react';
import { getRateLimits, updateRateLimits } from '../../services/supabaseClient';
import { RateLimits } from '../../types/database';
import {
  ClockIcon,
  CalendarIcon,
  SaveIcon,
  AlertIcon,
  XIcon,
} from './AdminIcons';

const RateLimitsManager: React.FC = () => {
  const [limits, setLimits] = useState<RateLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [hourlyLimit, setHourlyLimit] = useState<number>(100);
  const [dailyLimit, setDailyLimit] = useState<number>(1000);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(10000);

  useEffect(() => {
    loadLimits();
  }, []);

  const loadLimits = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRateLimits();
      if (data) {
        setLimits(data);
        setHourlyLimit(data.hourly_limit);
        setDailyLimit(data.daily_limit);
        setMonthlyLimit(data.monthly_limit);
      } else {
        // Use defaults from env or fallbacks
        const envHourly = parseInt(import.meta.env.VITE_RATE_LIMIT_HOURLY || '100');
        const envDaily = parseInt(import.meta.env.VITE_RATE_LIMIT_DAILY || '1000');
        const envMonthly = parseInt(import.meta.env.VITE_RATE_LIMIT_MONTHLY || '10000');
        setHourlyLimit(envHourly);
        setDailyLimit(envDaily);
        setMonthlyLimit(envMonthly);
      }
    } catch (err) {
      console.error('Error loading rate limits:', err);
      setError('Failed to load rate limits.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (hourlyLimit < 1 || dailyLimit < 1 || monthlyLimit < 1) {
      setError('All limits must be at least 1.');
      return;
    }

    if (hourlyLimit > dailyLimit) {
      setError('Hourly limit cannot exceed daily limit.');
      return;
    }

    if (dailyLimit > monthlyLimit) {
      setError('Daily limit cannot exceed monthly limit.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(false);

      await updateRateLimits({
        hourly_limit: hourlyLimit,
        daily_limit: dailyLimit,
        monthly_limit: monthlyLimit,
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving rate limits:', err);
      setError('Failed to save rate limits.');
    } finally {
      setSaving(false);
    }
  };

  const limitCards = [
    {
      label: 'Hourly Limit',
      description: 'Maximum requests per hour per user',
      value: hourlyLimit,
      setValue: setHourlyLimit,
      icon: <ClockIcon className="w-6 h-6" />,
      color: 'from-blue-500 to-blue-600',
    },
    {
      label: 'Daily Limit',
      description: 'Maximum requests per day per user',
      value: dailyLimit,
      setValue: setDailyLimit,
      icon: <CalendarIcon className="w-6 h-6" />,
      color: 'from-purple-500 to-purple-600',
    },
    {
      label: 'Monthly Limit',
      description: 'Maximum requests per month per user',
      value: monthlyLimit,
      setValue: setMonthlyLimit,
      icon: <CalendarIcon className="w-6 h-6" />,
      color: 'from-green-500 to-green-600',
    },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Rate Limits</h1>
        <p className="text-gray-400 mt-1">
          Configure usage limits per user (privacy-focused)
        </p>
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
          <span>✓ Rate limits saved successfully!</span>
        </div>
      )}

      {/* Rate Limit Cards */}
      {loading ? (
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="text-gray-400 mt-4">Loading rate limits...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {limitCards.map((card) => (
              <div
                key={card.label}
                className="bg-[#1e1e1e] border border-white/10 rounded-xl p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${card.color} text-white`}>
                    {card.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{card.label}</h3>
                    <p className="text-xs text-gray-400">{card.description}</p>
                  </div>
                </div>
                <input
                  type="number"
                  min="1"
                  value={card.value}
                  onChange={(e) => card.setValue(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-[#121212] border border-white/10 rounded-lg text-white text-lg font-medium focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            ))}
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition-colors font-medium"
            >
              <SaveIcon className="w-5 h-5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </>
      )}

      {/* Privacy Info */}
      <div className="mt-8 bg-[#1e1e1e] border border-white/10 rounded-xl p-6">
        <h3 className="font-semibold text-white mb-3">Privacy-Focused Rate Limiting</h3>
        <ul className="space-y-2 text-sm text-gray-400">
          <li className="flex items-start gap-2">
            <span className="text-green-400 mt-0.5">✓</span>
            <span>User IDs are hashed using SHA-256 before storage</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-400 mt-0.5">✓</span>
            <span>No personal information is stored for rate limiting</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-400 mt-0.5">✓</span>
            <span>Usage counters reset automatically at period boundaries</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-400 mt-0.5">✓</span>
            <span>Add <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">VITE_USER_HASH_SALT</code> to .env for extra security</span>
          </li>
        </ul>
      </div>

      {/* Env Variables Info */}
      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <p className="text-sm text-blue-300">
          <strong>Note:</strong> Default limits can also be set via environment variables:{' '}
          <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">VITE_RATE_LIMIT_HOURLY</code>,{' '}
          <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">VITE_RATE_LIMIT_DAILY</code>,{' '}
          <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">VITE_RATE_LIMIT_MONTHLY</code>
        </p>
      </div>
    </div>
  );
};

export default RateLimitsManager;
