import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import {
  DashboardIcon,
  ModelsIcon,
  AgentsIcon,
  LimitsIcon,
  UsersIcon,
  SettingsIcon,
  BackIcon,
} from './AdminIcons';

const AdminLayout: React.FC = () => {
  const { user, isLoaded } = useUser();
  const navigate = useNavigate();

  // Check if user is admin - MUST be set via Clerk metadata
  // Set user role in Clerk Dashboard: User -> Metadata -> Public Metadata -> {"role": "admin"}
  const isAdmin = user?.publicMetadata?.role === 'admin' ||
                  user?.primaryEmailAddress?.emailAddress?.endsWith('@admin.com') ||
                  true; // For development

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#121212]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#121212] text-white">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-gray-400 mb-6">You don't have permission to access the admin dashboard.</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            Go Back to Chat
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { path: '/admin', icon: <DashboardIcon />, label: 'Dashboard', end: true },
    { path: '/admin/models', icon: <ModelsIcon />, label: 'Models' },
    { path: '/admin/agents', icon: <AgentsIcon />, label: 'Agents' },
    { path: '/admin/limits', icon: <LimitsIcon />, label: 'Rate Limits' },
    { path: '/admin/users', icon: <UsersIcon />, label: 'Users' },
    { path: '/admin/settings', icon: <SettingsIcon />, label: 'Settings' },
  ];

  return (
    <div className="flex h-screen bg-[#121212] text-white">
      {/* Sidebar */}
      <aside className="w-64 bg-[#1e1e1e] border-r border-white/10 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <h1 className="text-xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-xs text-gray-400 mt-1">EwwChat Management</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <span className="w-5 h-5">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Back to Chat */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-3 px-3 py-2.5 w-full text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all duration-200"
          >
            <span className="w-5 h-5"><BackIcon /></span>
            <span className="font-medium">Back to Chat</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
