import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { 
  History as HistoryIcon, 
  GitCommit, 
  Tag, 
  Clock, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Info,
  Calendar,
  User,
  ArrowRight
} from 'lucide-react';

interface Deployment {
  id: string;
  projectId: string;
  commitHash: string;
  commitMessage: string;
  imageTag: string;
  status: 'pending' | 'building' | 'testing' | 'deploying' | 'success' | 'failed' | 'rolled_back';
  logs: string;
  createdAt: string;
  rollbackFrom: string | null;
  project?: {
    name: string;
  };
}

const History: React.FC = () => {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [selectedDep, setSelectedDep] = useState<Deployment | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDeployments = async () => {
    try {
      const res = await api.get('/deployments');
      setDeployments(res.data);
      if (res.data.length > 0 && !selectedDep) {
        setSelectedDep(res.data[0]);
      }
    } catch (e) {
      console.error('Error fetching deployments history:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeployments();
  }, []);

  const handleRollback = async (depId: string) => {
    if (!window.confirm('Are you sure you want to rollback to this build? This will trigger a new pipeline run using the image & code properties of this deployment.')) return;
    try {
      const res = await api.post(`/deployments/${depId}/rollback`);
      setSelectedDep(res.data);
      fetchDeployments();
      alert('Rollback triggered successfully! View progress on the Deployments page.');
    } catch (e: any) {
      alert(`Rollback failed: ${e.response?.data?.message || e.message}`);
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
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Deployment Audits & Rollback</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Verify historical deployment configurations and trigger manual Helm rollbacks.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Audit Table List */}
        <div className="lg:col-span-2 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Deployment Log Registry</span>
            <span className="text-xs text-gray-400">{deployments.length} Runs Total</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-600 dark:text-gray-400">
              <thead>
                <tr className="border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/5 text-gray-400 uppercase tracking-wider text-[10px] font-bold">
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Build Tag</th>
                  <th className="py-3 px-4">Commit Hash</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((dep) => {
                  const isSelected = selectedDep?.id === dep.id;
                  return (
                    <tr
                      key={dep.id}
                      onClick={() => setSelectedDep(dep)}
                      className={`border-b border-gray-100 dark:border-dark-border cursor-pointer hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition ${
                        isSelected ? 'bg-brand-500/5 dark:bg-brand-500/5 font-semibold text-gray-900 dark:text-white' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                          dep.status === 'success' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                          dep.status === 'failed' ? 'bg-red-500/10 text-red-600 dark:text-red-400' :
                          'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}>
                          {dep.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-700 dark:text-gray-300">
                        {dep.project?.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-1.5 py-0.5 rounded">
                          {dep.imageTag}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-gray-500">{dep.commitHash.substring(0, 7)}</td>
                      <td className="py-3.5 px-4 text-gray-400 whitespace-nowrap">
                        {new Date(dep.createdAt).toLocaleDateString()} {new Date(dep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  );
                })}
                {deployments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-gray-500 italic">
                      No deployments recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Detailed metadata audit & Rollback trigger */}
        <div className="space-y-6">
          {selectedDep ? (
            <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Deployment Audit Card</h3>
                <span className="text-[10px] text-gray-400 font-mono block mt-1">{selectedDep.id}</span>
              </div>

              {/* Status Alert block */}
              <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                selectedDep.status === 'success' 
                  ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                  : selectedDep.status === 'failed'
                  ? 'bg-red-500/5 border-red-500/20 text-red-700 dark:text-red-400'
                  : 'bg-amber-500/5 border-amber-500/20 text-amber-700 dark:text-amber-400'
              }`}>
                {selectedDep.status === 'success' ? (
                  <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
                ) : (
                  <XCircle size={18} className="shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <span className="text-xs font-bold capitalize">Deployment {selectedDep.status}</span>
                  <p className="text-[10px] opacity-90 leading-relaxed">
                    {selectedDep.status === 'success' 
                      ? 'The Kubernetes service and health endpoints are fully reachable and serving traffic successfully.' 
                      : 'The deployment pipeline encountered errors. Auto-rollbacks may have been initiated depending on service triggers.'}
                  </p>
                </div>
              </div>

              {/* Meta information */}
              <div className="space-y-3 pt-2 text-xs">
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border/40 pb-2">
                  <span className="text-gray-500 flex items-center gap-1.5"><Calendar size={13} /> Created</span>
                  <span className="text-gray-800 dark:text-gray-300 font-semibold">{new Date(selectedDep.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border/40 pb-2">
                  <span className="text-gray-500 flex items-center gap-1.5"><GitCommit size={13} /> Commit</span>
                  <span className="text-gray-800 dark:text-gray-300 font-mono">{selectedDep.commitHash.substring(0, 8)}</span>
                </div>
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border/40 pb-2">
                  <span className="text-gray-500 flex items-center gap-1.5"><Tag size={13} /> Version Tag</span>
                  <span className="text-gray-800 dark:text-gray-300 font-mono bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">{selectedDep.imageTag}</span>
                </div>
                {selectedDep.rollbackFrom && (
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-dark-border/40 pb-2 bg-amber-500/5 p-1 rounded border border-amber-500/10">
                    <span className="text-amber-500 font-bold flex items-center gap-1.5"><RotateCcw size={13} /> Rollback From</span>
                    <span className="text-amber-600 dark:text-amber-400 font-mono">{selectedDep.rollbackFrom.substring(0, 8)}</span>
                  </div>
                )}
              </div>

              {/* Commit Details block */}
              <div className="bg-gray-50 dark:bg-gray-800/10 border border-gray-100 dark:border-dark-border/40 rounded-xl p-3 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Commit Subject</span>
                <p className="text-xs text-gray-800 dark:text-gray-300 font-mono">{selectedDep.commitMessage}</p>
              </div>

              {/* Rollback actions button */}
              {selectedDep.status === 'success' && (
                <button
                  onClick={() => handleRollback(selectedDep.id)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition shadow-lg shadow-amber-500/10"
                >
                  <RotateCcw size={14} />
                  <span>Rollback Cluster to this Build</span>
                  <ArrowRight size={12} />
                </button>
              )}

            </div>
          ) : (
            <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-6 text-center text-gray-500 text-xs">
              Select a registry entry to check audit records.
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default History;
