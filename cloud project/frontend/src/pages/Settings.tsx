import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { Save, Bell, Globe, Mail, HelpCircle, ShieldCheck } from 'lucide-react';

const Settings: React.FC = () => {
  const [slackWebhook, setSlackWebhook] = useState('');
  const [discordWebhook, setDiscordWebhook] = useState('');
  const [emailNotifications, setEmailNotifications] = useState(false);
  const [alertEmailAddress, setAlertEmailAddress] = useState('');
  const [registryUrl, setRegistryUrl] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/settings');
        setSlackWebhook(res.data.slackWebhook || '');
        setDiscordWebhook(res.data.discordWebhook || '');
        setEmailNotifications(res.data.emailNotifications || false);
        setAlertEmailAddress(res.data.alertEmailAddress || '');
        setRegistryUrl(res.data.registryUrl || 'devops-registry.local');
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await api.post('/settings', {
        slackWebhook,
        discordWebhook,
        emailNotifications,
        alertEmailAddress,
        registryUrl
      });
      setMessage({ type: 'success', text: 'Configurations updated successfully!' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update configurations.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Workspace Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Configure Webhook integrations, Docker Registries, and Alert managers.</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg border text-sm font-semibold ${
          message.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
            : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* 1. Integration Webhooks */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-dark-border/40 pb-3">
            <Bell size={16} className="text-brand-500" />
            Integrations & Chatops Webhooks
          </h3>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                Slack Incoming Webhook URL
              </label>
              <input
                type="url"
                value={slackWebhook}
                onChange={(e) => setSlackWebhook(e.target.value)}
                placeholder="https://hooks.slack.com/services/T0000/B0000/XXXX"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                Discord Webhook URL
              </label>
              <input
                type="url"
                value={discordWebhook}
                onChange={(e) => setDiscordWebhook(e.target.value)}
                placeholder="https://discord.com/api/webhooks/000000/XXXXXX"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Email Notifications */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-dark-border/40 pb-3">
            <Mail size={16} className="text-brand-500" />
            Email Notification Alerts
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="font-semibold text-xs text-gray-800 dark:text-gray-300">Enable Email Delivery</label>
                <p className="text-[10px] text-gray-500">Send direct diagnostic messages to developers on pipeline breaks.</p>
              </div>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 bg-transparent border-gray-300 dark:border-dark-border"
              />
            </div>

            {emailNotifications && (
              <div className="animate-in fade-in slide-in-from-top-1 duration-100">
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  Notification Alert Address
                </label>
                <input
                  type="email"
                  required={emailNotifications}
                  value={alertEmailAddress}
                  onChange={(e) => setAlertEmailAddress(e.target.value)}
                  placeholder="alerts@company.local"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* 3. Global Infrastructure Configurations */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-dark-border/40 pb-3">
            <Globe size={16} className="text-brand-500" />
            Container Registry & Endpoint Paths
          </h3>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Target Docker Registry URL
            </label>
            <input
              type="text"
              required
              value={registryUrl}
              onChange={(e) => setRegistryUrl(e.target.value)}
              placeholder="e.g. devops-registry.local"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <p className="text-[10px] text-gray-400 mt-1.5 flex items-center gap-1">
              <HelpCircle size={12} className="text-gray-500" />
              This domain is injected into Docker and Helm templates for tagging.
            </p>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold transition shadow-lg shadow-brand-500/10 disabled:opacity-50"
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>

      </form>

    </div>
  );
};

export default Settings;
