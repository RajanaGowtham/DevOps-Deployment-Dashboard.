import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { 
  FolderGit2, 
  Terminal as TerminalIcon, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  Network,
  ArrowUpRight,
  Clock
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface Project {
  id: string;
  name: string;
  status: string;
}

interface Deployment {
  id: string;
  projectId: string;
  status: string;
  commitHash: string;
  imageTag: string;
  createdAt: string;
  project?: {
    name: string;
  };
}

const chartData = [
  { day: 'Mon', success: 4, failed: 1 },
  { day: 'Tue', success: 6, failed: 0 },
  { day: 'Wed', success: 3, failed: 2 },
  { day: 'Thu', success: 8, failed: 0 },
  { day: 'Fri', success: 7, failed: 1 },
  { day: 'Sat', success: 2, failed: 0 },
  { day: 'Sun', success: 5, failed: 0 },
];

const Dashboard: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [k8sCount, setK8sCount] = useState({ pods: 0, deployments: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projRes, depRes, podRes, k8sDepRes] = await Promise.all([
          api.get('/projects'),
          api.get('/deployments'),
          api.get('/k8s/pods'),
          api.get('/k8s/deployments')
        ]);
        setProjects(projRes.data);
        setDeployments(depRes.data);
        setK8sCount({
          pods: podRes.data.length,
          deployments: k8sDepRes.data.length
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalDeployments = deployments.length;
  const successfulDeployments = deployments.filter(d => d.status === 'success').length;
  const failedDeployments = deployments.filter(d => d.status === 'failed').length;
  
  const successRate = totalDeployments > 0 
    ? Math.round((successfulDeployments / totalDeployments) * 100) 
    : 100;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Workspace Overview</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Review deployment health, live pipeline builds, and Kubernetes stats.</p>
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Projects */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between hover:border-brand-500/50 transition duration-200">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Projects</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{projects.length}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <FolderGit2 size={20} />
          </div>
        </div>

        {/* Total Deployments */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between hover:border-brand-500/50 transition duration-200">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Runs</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalDeployments}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-brand-500 flex items-center justify-center">
            <TerminalIcon size={20} />
          </div>
        </div>

        {/* Success Rate */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between hover:border-brand-500/50 transition duration-200">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Pipeline Success Rate</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{successRate}%</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle size={20} />
          </div>
        </div>

        {/* Pods Running */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 flex items-center justify-between hover:border-brand-500/50 transition duration-200">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Active K8s Pods</span>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{k8sCount.pods}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Network size={20} />
          </div>
        </div>

      </div>

      {/* Main Charts & Overview section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Deployment Graph */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <TrendingUp size={16} className="text-brand-500" />
                Pipeline Execution Activity
              </h3>
              <p className="text-xs text-gray-500">Pipeline logs over the past week.</p>
            </div>
            <span className="text-xs font-bold text-brand-600 dark:text-brand-400">Weekly Summary</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorFailed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.15} />
                <XAxis dataKey="day" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#111827', 
                    borderColor: '#1f2937', 
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px'
                  }} 
                />
                <Area type="monotone" dataKey="success" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorSuccess)" name="Success" />
                <Area type="monotone" dataKey="failed" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorFailed)" name="Failed" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Links / Environment Summary */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5 mb-2">
              <Network size={16} className="text-brand-500" />
              Kubernetes Topology
            </h3>
            <p className="text-xs text-gray-500">Quick details on connected namespaces.</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border pb-2.5">
              <span className="text-xs text-gray-600 dark:text-gray-400">Total K8s Deployments</span>
              <span className="text-xs font-bold bg-indigo-500/10 text-brand-600 dark:text-brand-400 px-2.5 py-0.5 rounded-full">{k8sCount.deployments}</span>
            </div>
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border pb-2.5">
              <span className="text-xs text-gray-600 dark:text-gray-400">Total Namespace Groups</span>
              <span className="text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 rounded-full">4</span>
            </div>
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border pb-2.5">
              <span className="text-xs text-gray-600 dark:text-gray-400">Cluster IP Services</span>
              <span className="text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full">5</span>
            </div>
          </div>

          <Link
            to="/kubernetes"
            className="w-full mt-4 flex items-center justify-center gap-2 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700/80 text-xs font-semibold text-gray-700 dark:text-white transition duration-200"
          >
            <span>Launch K8s Console</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

      </div>

      {/* Recent Deployments Table */}
      <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Clock size={16} className="text-brand-500" />
              Recent Pipeline Deployments
            </h3>
            <p className="text-xs text-gray-500">History of last 5 system runs.</p>
          </div>
          <Link to="/deployments" className="text-xs text-brand-500 hover:underline font-semibold flex items-center gap-0.5">
            View All Runs
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
            <thead>
              <tr className="border-b border-gray-200 dark:border-dark-border text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                <th className="py-3 px-4">Run ID</th>
                <th className="py-3 px-4">App/Project</th>
                <th className="py-3 px-4">Git Commit</th>
                <th className="py-3 px-4">Image Release</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {deployments.slice(0, 5).map((dep) => (
                <tr key={dep.id} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-gray-850/10">
                  <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white">
                    <Link to={`/deployments?id=${dep.id}`} className="hover:text-brand-500 hover:underline">
                      {dep.id.substring(0, 8)}
                    </Link>
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">
                    {dep.project?.name || 'unknown'}
                  </td>
                  <td className="py-3 px-4 font-mono text-gray-500">
                    {dep.commitHash.substring(0, 7)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded font-mono">
                      {dep.imageTag}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-semibold text-[10px] uppercase ${
                      dep.status === 'success' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                      dep.status === 'failed' ? 'bg-red-500/10 text-red-600 dark:text-red-400' :
                      dep.status === 'pending' || dep.status === 'building' || dep.status === 'deploying' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                      'bg-gray-500/10 text-gray-600 dark:text-gray-400'
                    }`}>
                      {dep.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">
                    {new Date(dep.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {deployments.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-gray-500">
                    No deployments recorded. Build a project to start tracking logs!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
