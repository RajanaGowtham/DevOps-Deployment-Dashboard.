import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import Terminal from '../components/Terminal';
import { 
  Network, 
  Cpu, 
  RefreshCw, 
  Trash2, 
  Terminal as TerminalIcon, 
  Sliders, 
  Layers, 
  Zap,
  Info,
  X,
  Search,
  Filter
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Pod {
  name: string;
  namespace: string;
  status: string;
  restarts: number;
  age: string;
  cpu: string;
  memory: string;
  ip: string;
}

interface Deployment {
  name: string;
  namespace: string;
  ready: string;
  upToDate: number;
  available: number;
  age: string;
  replicas: number;
  image: string;
}

interface Service {
  name: string;
  namespace: string;
  type: string;
  clusterIp: string;
  externalIp: string;
  ports: string;
  age: string;
}

interface Event {
  time: string;
  type: string;
  reason: string;
  object: string;
  message: string;
}

const KubernetesResources: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // State
  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [selectedNamespace, setSelectedNamespace] = useState('all');
  const [activeTab, setActiveTab] = useState<'pods' | 'deployments' | 'services' | 'events'>('pods');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Lists
  const [pods, setPods] = useState<Pod[]>([]);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals / Drawer
  const [logPod, setLogPod] = useState<{ namespace: string; name: string } | null>(null);
  const [podLogs, setPodLogs] = useState('');
  const [logLoading, setLogLoading] = useState(false);

  const [scaleDeployment, setScaleDeployment] = useState<{ namespace: string; name: string; replicas: number } | null>(null);
  const [scaleValue, setScaleValue] = useState(1);
  const [submittingScale, setSubmittingScale] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const nsRes = await api.get('/k8s/namespaces');
      setNamespaces(nsRes.data);

      const nsQuery = selectedNamespace === 'all' ? '' : `?namespace=${selectedNamespace}`;
      const [podsRes, depsRes, svcsRes, evtsRes] = await Promise.all([
        api.get(`/k8s/pods${nsQuery}`),
        api.get(`/k8s/deployments${nsQuery}`),
        api.get(`/k8s/services${nsQuery}`),
        api.get(`/k8s/events${nsQuery}`)
      ]);

      setPods(podsRes.data);
      setDeployments(depsRes.data);
      setServices(svcsRes.data);
      setEvents(evtsRes.data);
    } catch (error) {
      console.error('Failed to load k8s resources:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedNamespace]);

  // View logs for a pod
  const viewPodLogs = async (namespace: string, podName: string) => {
    setLogPod({ namespace, name: podName });
    setLogLoading(true);
    setPodLogs('Connecting to pod container logs...');
    try {
      const res = await api.get(`/k8s/logs?namespace=${namespace}&podName=${podName}`);
      setPodLogs(res.data.logs);
    } catch (e: any) {
      setPodLogs(`Failed to fetch logs: ${e.response?.data?.message || e.message}`);
    } finally {
      setLogLoading(false);
    }
  };

  // Restart deployment
  const handleRestart = async (namespace: string, name: string) => {
    if (!window.confirm(`Trigger rollout restart for deployment ${name}?`)) return;
    try {
      await api.post('/k8s/restart', { namespace, name });
      alert(`Rollout restart triggered for ${name}`);
      fetchData();
    } catch (e: any) {
      alert(`Failed: ${e.response?.data?.message || e.message}`);
    }
  };

  // Scale deployment
  const openScaleModal = (namespace: string, name: string, replicas: number) => {
    setScaleDeployment({ namespace, name, replicas });
    setScaleValue(replicas);
  };

  const handleScaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scaleDeployment) return;
    setSubmittingScale(true);
    try {
      await api.post('/k8s/scale', {
        namespace: scaleDeployment.namespace,
        name: scaleDeployment.name,
        replicas: scaleValue
      });
      setScaleDeployment(null);
      fetchData();
    } catch (e: any) {
      alert(`Scale failed: ${e.response?.data?.message || e.message}`);
    } finally {
      setSubmittingScale(false);
    }
  };

  // Delete deployment
  const handleDelete = async (namespace: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete deployment ${name} and related pods?`)) return;
    try {
      await api.delete(`/k8s/delete?namespace=${namespace}&name=${name}`);
      fetchData();
    } catch (e: any) {
      alert(`Failed to delete: ${e.response?.data?.message || e.message}`);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Kubernetes Explorer</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Directly inspect pods, scale workloads, stream logs, and check events.</p>
        </div>

        {/* Namespace Filter */}
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">Namespace:</span>
          <select
            value={selectedNamespace}
            onChange={(e) => setSelectedNamespace(e.target.value)}
            className="text-xs bg-white dark:bg-dark-card dark:text-white border border-gray-300 dark:border-dark-border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-brand-500 focus:outline-none"
          >
            <option value="all">all namespaces</option>
            {namespaces.map((ns) => (
              <option key={ns} value={ns}>{ns}</option>
            ))}
          </select>

          <button
            onClick={fetchData}
            className="p-2.5 rounded-lg border border-gray-300 dark:border-dark-border text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            title="Refresh resources"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Tabs Selector & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-dark-border pb-px">
        <div className="flex gap-4">
          {(['pods', 'deployments', 'services', 'events'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setSearchQuery(''); }}
              className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 px-1 capitalize transition ${
                activeTab === tab
                  ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 mb-2">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder={`Filter ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-card dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            {/* 1. Pods Tab */}
            {activeTab === 'pods' && (
              <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3.5 px-5">Name</th>
                    <th className="py-3.5 px-5">Namespace</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Restarts</th>
                    <th className="py-3.5 px-5">Age</th>
                    <th className="py-3.5 px-5">IP</th>
                    <th className="py-3.5 px-5">Resource Usage</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pods
                    .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((pod) => (
                      <tr key={pod.name} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50/50 dark:hover:bg-gray-850/5">
                        <td className="py-3 px-5 font-mono text-gray-900 dark:text-white font-bold">{pod.name}</td>
                        <td className="py-3 px-5 text-gray-500 font-semibold">{pod.namespace}</td>
                        <td className="py-3 px-5">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                            pod.status === 'Running' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                            pod.status === 'Terminating' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 animate-pulse' :
                            'bg-red-500/10 text-red-600'
                          }`}>
                            {pod.status}
                          </span>
                        </td>
                        <td className="py-3 px-5 font-mono text-gray-500">{pod.restarts}</td>
                        <td className="py-3 px-5 text-gray-500">{pod.age}</td>
                        <td className="py-3 px-5 font-mono text-gray-500">{pod.ip}</td>
                        <td className="py-3 px-5 text-gray-500">
                          <span className="inline-flex gap-2">
                            <span>CPU: <strong className="text-gray-700 dark:text-gray-300 font-mono">{pod.cpu}</strong></span>
                            <span>MEM: <strong className="text-gray-700 dark:text-gray-300 font-mono">{pod.memory}</strong></span>
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            onClick={() => viewPodLogs(pod.namespace, pod.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-white text-[10px] font-bold transition"
                          >
                            <TerminalIcon size={10} />
                            <span>Logs</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {/* 2. Deployments Tab */}
            {activeTab === 'deployments' && (
              <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3.5 px-5">Name</th>
                    <th className="py-3.5 px-5">Namespace</th>
                    <th className="py-3.5 px-5">Ready Pods</th>
                    <th className="py-3.5 px-5">Up-to-date</th>
                    <th className="py-3.5 px-5">Available</th>
                    <th className="py-3.5 px-5">Age</th>
                    <th className="py-3.5 px-5">Image Tag</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deployments
                    .filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((dep) => (
                      <tr key={dep.name} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50/50 dark:hover:bg-gray-850/5">
                        <td className="py-3 px-5 font-mono text-gray-900 dark:text-white font-bold">{dep.name}</td>
                        <td className="py-3 px-5 text-gray-500 font-semibold">{dep.namespace}</td>
                        <td className="py-3 px-5">
                          <span className="font-mono text-gray-700 dark:text-gray-300 font-bold bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                            {dep.ready}
                          </span>
                        </td>
                        <td className="py-3 px-5 font-mono text-gray-500">{dep.upToDate}</td>
                        <td className="py-3 px-5 font-mono text-gray-500">{dep.available}</td>
                        <td className="py-3 px-5 text-gray-500">{dep.age}</td>
                        <td className="py-3 px-5 font-mono text-[10px] text-gray-500 max-w-[120px] truncate" title={dep.image}>
                          {dep.image}
                        </td>
                        <td className="py-3 px-5 text-right space-x-1.5 whitespace-nowrap">
                          {isAdmin && (
                            <button
                              onClick={() => openScaleModal(dep.namespace, dep.name, dep.replicas)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-500/10 hover:bg-brand-500 hover:text-white text-brand-600 dark:text-brand-400 text-[10px] font-bold transition"
                            >
                              <Sliders size={10} />
                              <span>Scale</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleRestart(dep.namespace, dep.name)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500 hover:text-white text-amber-600 dark:text-amber-400 text-[10px] font-bold transition"
                          >
                            <RefreshCw size={10} />
                            <span>Restart</span>
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(dep.namespace, dep.name)}
                              className="p-1 rounded bg-red-500/10 hover:bg-red-500 hover:text-white text-red-600 transition"
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {/* 3. Services Tab */}
            {activeTab === 'services' && (
              <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3.5 px-5">Name</th>
                    <th className="py-3.5 px-5">Namespace</th>
                    <th className="py-3.5 px-5">Type</th>
                    <th className="py-3.5 px-5">Cluster IP</th>
                    <th className="py-3.5 px-5">External IP</th>
                    <th className="py-3.5 px-5">Port Mapping</th>
                    <th className="py-3.5 px-5">Age</th>
                  </tr>
                </thead>
                <tbody>
                  {services
                    .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((svc) => (
                      <tr key={svc.name} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50/50 dark:hover:bg-gray-850/5">
                        <td className="py-3 px-5 font-mono text-gray-900 dark:text-white font-bold">{svc.name}</td>
                        <td className="py-3 px-5 text-gray-500 font-semibold">{svc.namespace}</td>
                        <td className="py-3 px-5 text-gray-500">{svc.type}</td>
                        <td className="py-3 px-5 font-mono text-gray-500">{svc.clusterIp}</td>
                        <td className="py-3 px-5 font-mono text-gray-500">{svc.externalIp}</td>
                        <td className="py-3 px-5 font-mono text-gray-500">{svc.ports}</td>
                        <td className="py-3 px-5 text-gray-500">{svc.age}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {/* 4. Events Tab */}
            {activeTab === 'events' && (
              <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3.5 px-5">Last Seen</th>
                    <th className="py-3.5 px-5">Type</th>
                    <th className="py-3.5 px-5">Reason</th>
                    <th className="py-3.5 px-5">Object</th>
                    <th className="py-3.5 px-5">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {events
                    .filter(e => e.message.toLowerCase().includes(searchQuery.toLowerCase()) || e.reason.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((evt, idx) => (
                      <tr key={idx} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50/50 dark:hover:bg-gray-850/5">
                        <td className="py-3 px-5 text-gray-500 whitespace-nowrap">{evt.time}</td>
                        <td className="py-3 px-5">
                          <span className={`inline-flex px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                            evt.type === 'Warning' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                          }`}>
                            {evt.type}
                          </span>
                        </td>
                        <td className="py-3 px-5 font-semibold text-gray-700 dark:text-gray-300">{evt.reason}</td>
                        <td className="py-3 px-5 font-mono text-gray-500">{evt.object}</td>
                        <td className="py-3 px-5 text-gray-900 dark:text-white leading-relaxed">{evt.message}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
            
            {/* Empty views */}
            {((activeTab === 'pods' && pods.length === 0) ||
              (activeTab === 'deployments' && deployments.length === 0) ||
              (activeTab === 'services' && services.length === 0) ||
              (activeTab === 'events' && events.length === 0)) && (
              <div className="p-8 text-center text-gray-500">
                No active resources found in this scope.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pod Logs Drawer Popover */}
      {logPod && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-end">
          <div className="w-full max-w-3xl bg-[#030712] border-l border-[#1f2937] h-screen flex flex-col shadow-2xl animate-in slide-in-from-right duration-150">
            {/* Drawer Header */}
            <div className="px-6 py-4 bg-[#0c111d] border-b border-[#1f2937] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TerminalIcon size={16} className="text-brand-500" />
                <h3 className="font-bold font-mono text-xs text-white">logs: {logPod.name}</h3>
              </div>
              <button
                onClick={() => setLogPod(null)}
                className="p-1 rounded-lg hover:bg-gray-800 text-gray-400"
              >
                <X size={18} />
              </button>
            </div>

            {/* Logs Area */}
            <div className="flex-1 p-6 overflow-y-auto">
              <Terminal logs={podLogs} isLoading={logLoading} />
            </div>
          </div>
        </div>
      )}

      {/* Scaling Modal popup */}
      {scaleDeployment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-card flex items-center justify-between">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                <Sliders size={14} className="text-brand-500" />
                Scale Deployment: {scaleDeployment.name}
              </h3>
              <button onClick={() => setScaleDeployment(null)} className="text-gray-500 hover:text-gray-700">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleScaleSubmit} className="p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Replica Count</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400 font-mono text-sm">{scaleValue}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={scaleValue}
                  onChange={(e) => setScaleValue(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-gray-200 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
                <div className="flex justify-between text-[10px] text-gray-400">
                  <span>0 (Shutdown)</span>
                  <span>5 (Balanced)</span>
                  <span>10 (Max limits)</span>
                </div>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/10 p-3 rounded-lg flex items-start gap-2">
                <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-gray-500">
                  Increasing replicas schedules pods across nodes. Decreasing kills running pods gracefully.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setScaleDeployment(null)}
                  className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingScale}
                  className="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {submittingScale ? 'Scaling...' : 'Apply Scale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default KubernetesResources;
