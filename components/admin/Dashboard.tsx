import React, { useState, useEffect } from 'react';
import { getDashboardStats } from '../../services/supabaseClient';
import { DashboardStats } from '../../types/database';
import {
  ModelsIcon,
  AgentsIcon,
  UsersIcon,
  ClockIcon,
  AlertIcon,
} from './AdminIcons';

const statCards = [
  {
    title: 'Total Users',
    key: 'totalUsers' as keyof DashboardStats,
    icon: <UsersIcon className="w-6 h-6" />,
    color: 'from-blue-500 to-blue-600',
  },
  {
    title: 'Active Users',
    key: 'activeUsers' as keyof DashboardStats,
    icon: <UsersIcon className="w-6 h-6" />,
    color: 'from-green-500 to-green-600',
  },
  {
    title: 'Enabled Models',
    key: 'enabledModels' as keyof DashboardStats,
    secondaryKey: 'totalModels' as keyof DashboardStats,
    icon: <ModelsIcon className="w-6 h-6" />,
    color: 'from-purple-500 to-purple-600',
  },
  {
    title: 'Custom Agents',
    key: 'totalAgents' as keyof DashboardStats,
    icon: <AgentsIcon className="w-6 h-6" />,
    color: 'from-orange-500 to-orange-600',
  },
  {
    title: 'Total Requests',
    key: 'totalRequests' as keyof DashboardStats,
    icon: <ClockIcon className="w-6 h-6" />,
    color: 'from-pink-500 to-pink-600',
  },
];

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
      setError('Failed to load dashboard statistics. Make sure Supabase is configured correctly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard Overview</h1>
        <p className="text-gray-400 mt-1">Monitor your EwwChat platform</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400">
          <AlertIcon className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {statCards.map((card) => (
          <div
            key={card.key}
            className="bg-[#1e1e1e] border border-white/10 rounded-xl p-5 hover:border-white/20 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg bg-gradient-to-br ${card.color} text-white`}>
                {card.icon}
              </div>
            </div>
            <div className="text-2xl font-bold text-white">
              {loading ? (
                <div className="h-8 w-16 bg-white/10 animate-pulse rounded" />
              ) : stats ? (
                <>
                  {stats[card.key]}
                  {card.secondaryKey && (
                    <span className="text-sm text-gray-400 font-normal ml-1">
                      / {stats[card.secondaryKey]}
                    </span>
                  )}
                </>
              ) : (
                '0'
              )}
            </div>
            <div className="text-sm text-gray-400 mt-1">{card.title}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-[#1e1e1e] border border-white/10 rounded-xl p-6 mb-8">
        <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <a
            href="/admin/models"
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all duration-200 group"
          >
            <ModelsIcon className="w-8 h-8 text-purple-400 mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-medium text-white">Manage Models</h3>
            <p className="text-sm text-gray-400 mt-1">Enable or disable AI models</p>
          </a>
          <a
            href="/admin/agents"
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all duration-200 group"
          >
            <AgentsIcon className="w-8 h-8 text-orange-400 mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-medium text-white">Create Agent</h3>
            <p className="text-sm text-gray-400 mt-1">Add custom AI agents</p>
          </a>
          <a
            href="/admin/limits"
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all duration-200 group"
          >
            <ClockIcon className="w-8 h-8 text-blue-400 mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-medium text-white">Rate Limits</h3>
            <p className="text-sm text-gray-400 mt-1">Configure usage limits</p>
          </a>
          <a
            href="/admin/users"
            className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all duration-200 group"
          >
            <UsersIcon className="w-8 h-8 text-green-400 mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-medium text-white">Manage Users</h3>
            <p className="text-sm text-gray-400 mt-1">View and manage users</p>
          </a>
        </div>
      </div>

      {/* Setup Guide */}
      <div className="bg-[#1e1e1e] border border-white/10 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Setup Guide</h2>
        <div className="space-y-4">
          <div className="flex items-start gap-4 p-4 bg-white/5 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold flex-shrink-0">
              1
            </div>
            <div>
              <h3 className="font-medium text-white">Configure Supabase</h3>
              <p className="text-sm text-gray-400 mt-1">
                Add your <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">VITE_SUPABASE_URL</code> and{' '}
                <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">VITE_SUPABASE_ANON_KEY</code> to your .env file.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-4 bg-white/5 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold flex-shrink-0">
              2
            </div>
            <div>
              <h3 className="font-medium text-white">Run Database Migrations</h3>
              <p className="text-sm text-gray-400 mt-1">
                Execute the SQL schema in your Supabase dashboard to create the required tables.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-4 bg-white/5 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold flex-shrink-0">
              3
            </div>
            <div>
              <h3 className="font-medium text-white">Sync Models</h3>
              <p className="text-sm text-gray-400 mt-1">
                Go to the Models page and click "Sync from OpenRouter" to fetch available models.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
