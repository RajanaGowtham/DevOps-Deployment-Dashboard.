import React, { useEffect, useState } from 'react';
import { 
  AreaChart, 
  Area, 
  LineChart, 
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { 
  Activity, 
  Database, 
  HardDrive, 
  Cpu, 
  Search, 
  Gauge, 
  CheckCircle,
  FileCheck
} from 'lucide-react';

interface MetricData {
  time: string;
  cpu: number;
  memory: number;
  network: number;
}

const generateInitialData = (): MetricData[] => {
  const data: MetricData[] = [];
  const now = new Date();
  for (let i = 15; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 5000);
    data.push({
      time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      cpu: Math.floor(Math.random() * 25) + 35, // 35% - 60%
      memory: Math.floor(Math.random() * 10) + 70, // 70% - 80%
      network: Math.floor(Math.random() * 50) + 120 // 120 - 170 KB/s
    });
  }
  return data;
};

const Monitoring: React.FC = () => {
  const [metrics, setMetrics] = useState<MetricData[]>(generateInitialData());
  const [query, setQuery] = useState('sum(rate(container_cpu_usage_seconds_total[5m])) by (pod)');
  const [queryOutput, setQueryOutput] = useState<any[]>([]);
  const [querying, setQuerying] = useState(false);

  // Live metrics update
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      
      setMetrics((prev) => {
        const next = [...prev.slice(1)];
        next.push({
          time: timeStr,
          cpu: Math.floor(Math.random() * 20) + 40,
          memory: Math.floor(Math.random() * 5) + 75,
          network: Math.floor(Math.random() * 80) + 100
        });
        return next;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const handleQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    setQuerying(true);
    
    // Simulate PromQL execution delay
    setTimeout(() => {
      setQueryOutput([
        { metric: { pod: 'auth-service-5c8bd456-xy7z1', namespace: 'production' }, value: [Date.now() / 1000, '0.012'] },
        { metric: { pod: 'auth-service-5c8bd456-xy7z2', namespace: 'production' }, value: [Date.now() / 1000, '0.015'] },
        { metric: { pod: 'payment-gateway-7bcf984-ab2c4', namespace: 'production' }, value: [Date.now() / 1000, '0.045'] },
        { metric: { pod: 'frontend-deployment-85c4d-pqr51', namespace: 'production' }, value: [Date.now() / 1000, '0.008'] }
      ]);
      setQuerying(false);
    }, 800);
  };

  const latest = metrics[metrics.length - 1];

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Prometheus Live Monitoring</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Live telemetry, node capacities, and Prometheus PromQL console.</p>
      </div>

      {/* Cluster summary values */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* CPU */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 uppercase">Avg Cluster CPU</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white font-mono">{latest.cpu}%</h3>
            <span className="text-[10px] text-gray-500 block">4 Core Limits (Minikube)</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Cpu size={20} />
          </div>
        </div>

        {/* Memory */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 uppercase">Memory Allocation</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white font-mono">{latest.memory}%</h3>
            <span className="text-[10px] text-gray-500 block">6.2 GB / 8.0 GB Used</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Database size={20} />
          </div>
        </div>

        {/* Network */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 uppercase">I/O Network speed</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white font-mono">{latest.network} KB/s</h3>
            <span className="text-[10px] text-gray-500 block">Active socket streaming</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-brand-500 flex items-center justify-center">
            <Activity size={20} />
          </div>
        </div>

        {/* Storage */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-400 uppercase">Persistent Volumes</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white font-mono">34%</h3>
            <span className="text-[10px] text-gray-500 block">17.1 GB / 50.0 GB Alloc</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <HardDrive size={20} />
          </div>
        </div>

      </div>

      {/* Dynamic charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CPU Chart */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Cpu size={16} className="text-brand-500" />
            Live CPU Load Telemetry (Millicores)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.15} />
                <XAxis dataKey="time" stroke="#9ca3af" fontSize={9} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={9} tickLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#fff', fontSize: '11px' }} />
                <Line type="monotone" dataKey="cpu" stroke="#8b5cf6" strokeWidth={2.5} dot={false} name="CPU Load" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Memory Chart */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Database size={16} className="text-brand-500" />
            Active Memory Allocation (RAM)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <defs>
                  <linearGradient id="colorMem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.15} />
                <XAxis dataKey="time" stroke="#9ca3af" fontSize={9} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={9} tickLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#fff', fontSize: '11px' }} />
                <Area type="monotone" dataKey="memory" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorMem)" name="Memory Usage" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* PromQL Console simulator */}
      <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5">
        <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
          <Gauge size={16} className="text-brand-500" />
          Prometheus PromQL Query Console
        </h3>
        
        <form onSubmit={handleQuery} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 px-4 py-2 text-xs font-mono rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="Type PromQL query expression..."
          />
          <button
            type="submit"
            disabled={querying}
            className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50"
          >
            <Search size={14} />
            <span>Execute</span>
          </button>
        </form>

        {/* Results Console */}
        <div className="mt-4">
          <div className="bg-[#030712] border border-[#1f2937] rounded-xl overflow-hidden shadow-md">
            <div className="px-4 py-2.5 bg-[#0c111d] border-b border-[#1f2937] flex items-center justify-between">
              <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Prometheus Query Output</span>
              <span className="inline-flex items-center gap-1 text-[9px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-bold uppercase">
                <CheckCircle size={10} />
                200 OK
              </span>
            </div>
            
            <div className="p-4 font-mono text-xs text-gray-300 min-h-[120px] max-h-[220px] overflow-y-auto">
              {querying ? (
                <div className="flex items-center gap-2 text-gray-500 py-4">
                  <LoaderIcon className="animate-spin text-brand-500" />
                  <span>Fetching metrics evaluation from cluster database...</span>
                </div>
              ) : queryOutput.length > 0 ? (
                <pre className="space-y-1 select-text">
                  {JSON.stringify({ status: "success", data: { resultType: "vector", result: queryOutput } }, null, 2)}
                </pre>
              ) : (
                <span className="text-gray-500 italic">No query has been evaluated yet. Press 'Execute' to parse your PromQL string.</span>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

const LoaderIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);

export default Monitoring;
