import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  Edit, 
  ShieldAlert, 
  Activity, 
  Plus, 
  X,
  ShieldCheck,
  Clock
} from 'lucide-react';

interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'developer';
  createdAt: string;
}

interface AuditLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  createdAt: string;
  user?: {
    username: string;
    role: string;
  };
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form states
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('developer');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [userRes, logRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/audit-logs')
      ]);
      setUsers(userRes.data);
      setAuditLogs(logRes.data);
    } catch (e) {
      console.error('Failed to load user management details:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingUser) {
        // Edit User
        await api.put(`/admin/users/${editingUser.id}`, {
          username,
          email,
          role,
          ...(password ? { password } : {})
        });
      } else {
        // Create User
        await api.post('/admin/users', {
          username,
          email,
          password,
          role
        });
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Operation failed. Verify parameters.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setUsername(user.username);
    setEmail(user.email);
    setRole(user.role);
    setPassword(''); // leave empty to avoid change
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user account?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      fetchData();
    } catch (err: any) {
      alert(`Delete failed: ${err.response?.data?.message || err.message}`);
    }
  };

  const resetForm = () => {
    setEditingUser(null);
    setUsername('');
    setEmail('');
    setPassword('');
    setRole('developer');
    setError('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Admin Administration</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage user accounts, credentials, access levels, and view global audit logs.</p>
        </div>

        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-lg shadow-brand-500/10 text-xs w-fit"
        >
          <UserPlus size={16} />
          <span>Provision User</span>
        </button>
      </div>

      {/* Grid: Users List Left, Audit Logs Right */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Side: Users list */}
        <div className="xl:col-span-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl shadow-sm overflow-hidden h-fit">
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <Users size={15} /> Registered Accounts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
              <thead>
                <tr className="border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/5 text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                  <th className="py-3 px-5">Username</th>
                  <th className="py-3 px-5">Email Address</th>
                  <th className="py-3 px-5">Role Permission</th>
                  <th className="py-3 px-5">Provision Date</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50/50 dark:hover:bg-gray-850/5">
                    <td className="py-3.5 px-5 font-bold text-gray-900 dark:text-white">{u.username}</td>
                    <td className="py-3.5 px-5 font-medium text-gray-600 dark:text-gray-300">{u.email}</td>
                    <td className="py-3.5 px-5">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        u.role === 'admin' 
                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' 
                          : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="py-3.5 px-5 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => handleEdit(u)}
                        className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-800 transition"
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Audit Logs */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl shadow-sm overflow-hidden flex flex-col max-h-[500px]">
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <Activity size={15} /> System Audit Trail
            </span>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-dark-border overflow-y-auto flex-1 p-4 space-y-4">
            {auditLogs.map((log) => (
              <div key={log.id} className="text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800 dark:text-gray-300 font-mono text-[10px] uppercase tracking-wider bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-gray-400 flex items-center gap-1 font-mono">
                    <Clock size={10} />
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-[11px] select-text">
                  {log.details}
                </p>
                <div className="text-[10px] text-gray-400 font-semibold italic">
                  By: {log.user?.username || 'System'} ({log.user?.role || 'Daemon'})
                </div>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <div className="text-center text-xs text-gray-500 py-6">
                No audit entries recorded.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Create / Edit Modal popup */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-card flex items-center justify-between">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                <Users size={16} className="text-brand-500" />
                {editingUser ? `Modify Account: ${editingUser.username}` : 'Provision Workspace Member'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={16} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 p-2.5 rounded-lg text-xs font-semibold">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  placeholder="Unique ID username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@company.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                  Password {editingUser && '(Leave blank to retain current)'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                  Access Level
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-card dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="developer">Developer (ReadOnly cluster, Deploy rights)</option>
                  <option value="admin">Administrator (Full rights + settings)</option>
                </select>
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-dark-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {submitting ? 'Applying...' : editingUser ? 'Update Account' : 'Register Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default UserManagement;
