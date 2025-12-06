import React, { useState, useEffect } from 'react';
import { getUsers, updateUserStatus, updateUserRole } from '../../services/supabaseClient';
import { User } from '../../types/database';
import {
  SearchIcon,
  AlertIcon,
  XIcon,
  RefreshIcon,
} from './AdminIcons';

const UsersManager: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'suspended' | 'banned'>('all');
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getUsers();
      setUsers(data || []);
    } catch (err) {
      console.error('Error loading users:', err);
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (user: User, status: 'active' | 'suspended' | 'banned') => {
    try {
      setUpdatingIds(prev => new Set(prev).add(user.id));
      await updateUserStatus(user.id, status);
      setUsers(prev =>
        prev.map(u => (u.id === user.id ? { ...u, status } : u))
      );
    } catch (err) {
      console.error('Error updating user status:', err);
      setError('Failed to update user status.');
    } finally {
      setUpdatingIds(prev => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
    }
  };

  const handleRoleChange = async (user: User, role: 'user' | 'admin') => {
    try {
      setUpdatingIds(prev => new Set(prev).add(user.id));
      await updateUserRole(user.id, role);
      setUsers(prev =>
        prev.map(u => (u.id === user.id ? { ...u, role } : u))
      );
    } catch (err) {
      console.error('Error updating user role:', err);
      setError('Failed to update user role.');
    } finally {
      setUpdatingIds(prev => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch =
      (user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (user.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (user.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    
    const matchesStatus =
      filterStatus === 'all' || user.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'suspended':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'banned':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getRoleColor = (role: string) => {
    return role === 'admin'
      ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      : 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-gray-400 mt-1">
            {users.length} total users
          </p>
        </div>
        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors border border-white/10"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search users by email or name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#1e1e1e] border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'active', 'suspended', 'banned'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setFilterStatus(filter)}
              className={`px-4 py-2.5 rounded-lg font-medium transition-colors ${
                filterStatus === filter
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#1e1e1e] text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-[#1e1e1e] border border-white/10 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
            <p className="text-gray-400 mt-4">Loading users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-400">
              {users.length === 0
                ? 'No users found. Users will appear here after they sign in.'
                : 'No users match your search criteria.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left p-4 text-sm font-medium text-gray-400">User</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400">Role</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400 hidden lg:table-cell">Usage</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400 hidden md:table-cell">Joined</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const usage = user.user_usage?.[0];
                  const isUpdating = updatingIds.has(user.id);
                  
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt=""
                              className="w-10 h-10 rounded-full"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-medium">
                              {(user.first_name?.[0] || user.email?.[0] || '?').toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-white">
                              {user.first_name || user.last_name
                                ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                                : 'Unknown'}
                            </div>
                            <div className="text-sm text-gray-400">{user.email || 'No email'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                            user.status
                          )}`}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium border ${getRoleColor(
                            user.role
                          )}`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4 hidden lg:table-cell">
                        {usage ? (
                          <div className="text-sm">
                            <div className="text-white">{usage.total_count} total</div>
                            <div className="text-gray-500 text-xs">
                              {usage.daily_count} today
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500 text-sm">No usage</span>
                        )}
                      </td>
                      <td className="p-4 hidden md:table-cell">
                        <span className="text-sm text-gray-400">
                          {new Date(user.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={user.status}
                            onChange={(e) =>
                              handleStatusChange(
                                user,
                                e.target.value as 'active' | 'suspended' | 'banned'
                              )
                            }
                            disabled={isUpdating}
                            className="px-2 py-1 bg-[#121212] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                            <option value="banned">Banned</option>
                          </select>
                          <select
                            value={user.role}
                            onChange={(e) =>
                              handleRoleChange(user, e.target.value as 'user' | 'admin')
                            }
                            disabled={isUpdating}
                            className="px-2 py-1 bg-[#121212] border border-white/10 rounded text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <p className="text-sm text-blue-300">
          <strong>Note:</strong> Users are synced from Clerk when they sign in. 
          To set up admin roles, you can also configure them in your Clerk dashboard using public metadata.
        </p>
      </div>
    </div>
  );
};

export default UsersManager;
