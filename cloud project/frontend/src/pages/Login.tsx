import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Info } from 'lucide-react';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Verify credentials.');
      setSubmitting(false);
    }
  };

  const handleQuickFill = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-bg p-6">
      <div className="w-full max-w-md bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl shadow-xl p-8 space-y-6">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-lg">
            <ShieldCheck size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Sign In</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">DevOps Deployment & Kubernetes Control</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
              placeholder="Enter your username"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent focus:ring-2 focus:ring-brand-500 focus:outline-none dark:text-white"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium shadow-lg shadow-brand-500/15 hover:shadow-brand-500/30 transition-all duration-200 disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-sm text-gray-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-500 hover:underline font-semibold">
            Create account
          </Link>
        </div>

        {/* Quick Seeding Help */}
        <div className="border-t border-gray-200 dark:border-dark-border pt-4">
          <div className="flex items-start gap-2 bg-indigo-500/5 border border-indigo-500/10 p-3 rounded-lg text-xs text-gray-500 dark:text-gray-400">
            <Info size={14} className="text-brand-500 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <span className="font-bold text-gray-700 dark:text-gray-300">Quick Test Credentials (Click to prefill):</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleQuickFill('admin', 'admin123')}
                  className="bg-brand-600/10 hover:bg-brand-600/20 text-brand-600 dark:text-brand-400 px-2.5 py-1 rounded font-semibold transition"
                >
                  Admin (admin / admin123)
                </button>
                <button
                  onClick={() => handleQuickFill('dev', 'dev123')}
                  className="bg-brand-600/10 hover:bg-brand-600/20 text-brand-600 dark:text-brand-400 px-2.5 py-1 rounded font-semibold transition"
                >
                  Developer (dev / dev123)
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
