import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  GitBranch, 
  PlaySquare, 
  Network, 
  Activity, 
  History, 
  Settings, 
  Users,
  Terminal as TerminalIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Projects', path: '/projects', icon: GitBranch },
    { name: 'Deployments', path: '/deployments', icon: PlaySquare },
    { name: 'K8s Cluster', path: '/kubernetes', icon: Network },
    { name: 'Monitoring', path: '/monitoring', icon: Activity },
    { name: 'History & Rollback', path: '/history', icon: History },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white dark:bg-dark-card border-r border-gray-200 dark:border-dark-border flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-gray-200 dark:border-dark-border flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shadow-brand-500/20">
          <TerminalIcon size={18} />
        </div>
        <div>
          <h1 className="font-bold text-sm text-gray-900 dark:text-white leading-none">DevOps Center</h1>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-semibold tracking-wider uppercase">Kubernetes In-One</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-100 border-l-4 border-brand-500 pl-3 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-white'
              }`
            }
          >
            <item.icon size={18} className="shrink-0" />
            {item.name}
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <div className="pt-4 pb-2 px-4">
              <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 tracking-wider uppercase">Administration</span>
            </div>
            <NavLink
              to="/users"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-500/10 text-brand-600 dark:text-brand-100 border-l-4 border-brand-500 pl-3 font-semibold'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-white'
                }`
              }
            >
              <Users size={18} className="shrink-0" />
              User Management
            </NavLink>
          </>
        )}
      </nav>

      {/* User Footer Profile */}
      <div className="p-4 border-t border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-semibold text-sm">
            {user?.username.substring(0, 2).toUpperCase() || 'US'}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.username}</h4>
            <span className="text-[11px] text-gray-500 dark:text-gray-400 capitalize bg-gray-200/50 dark:bg-gray-800/80 px-1.5 py-0.5 rounded">
              {user?.role}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
