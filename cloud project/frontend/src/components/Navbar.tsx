import React, { useEffect, useState } from 'react';
import { Sun, Moon, LogOut, ShieldAlert, Cpu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../utils/api';

const Navbar: React.FC = () => {
  const { logout, user } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const [clusterStatus, setClusterStatus] = useState<{ connected: boolean; mode: string }>({
    connected: false,
    mode: 'simulation'
  });

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await api.get('/k8s/status');
        setClusterStatus(res.data);
      } catch (error) {
        console.error('K8s connection check failed:', error);
      }
    };
    fetchStatus();
    // Poll connection status every 20 seconds
    const interval = setInterval(fetchStatus, 20000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 bg-white dark:bg-dark-card border-b border-gray-200 dark:border-dark-border px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <h2 className="font-semibold text-gray-800 dark:text-white hidden sm:block">
          Welcome back, <span className="text-brand-500 font-bold">{user?.username}</span>
        </h2>
      </div>

      {/* Control Buttons & Cluster status */}
      <div className="flex items-center gap-4">
        {/* Kubernetes Cluster Status Indicator */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
          clusterStatus.connected 
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
        }`}>
          <div className={`w-2 h-2 rounded-full ${clusterStatus.connected ? 'bg-emerald-500' : 'bg-amber-500'} pulse-active`} />
          <span className="capitalize">{clusterStatus.mode === 'cluster' ? 'Live K8s Cluster' : 'Simulation Mode'}</span>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-colors"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Logout */}
        <button
          onClick={logout}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 border border-red-200 dark:border-red-900/30 transition-all"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
