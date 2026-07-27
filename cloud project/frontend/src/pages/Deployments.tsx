import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import io from 'socket.io-client';
import api from '../utils/api';
import Terminal from '../components/Terminal';
import { 
  Play, 
  GitCommit, 
  Tag, 
  Clock, 
  Download, 
  RotateCcw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Loader2,
  ListFilter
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
  project?: {
    name: string;
  };
}

interface Project {
  id: string;
  name: string;
}

const socket = io('http://localhost:5000');

const Deployments: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedDep, setSelectedDep] = useState<Deployment | null>(null);
  const [projectFilter, setProjectFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch all initial data
  const fetchData = async () => {
    try {
      const [depRes, projRes] = await Promise.all([
        api.get('/deployments'),
        api.get('/projects')
      ]);
      setDeployments(depRes.data);
      setProjects(projRes.data);

      // Handle redirect query parameter from projects page trigger
      const targetId = searchParams.get('id');
      if (targetId) {
        const found = depRes.data.find((d: Deployment) => d.id === targetId);
        if (found) setSelectedDep(found);
      } else if (depRes.data.length > 0 && !selectedDep) {
        setSelectedDep(depRes.data[0]);
      }
    } catch (error) {
      console.error('Failed to load deployments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Global pipeline updates
    socket.on('global_deployment_update', () => {
      fetchData();
    });

    return () => {
      socket.off('global_deployment_update');
    };
  }, [searchParams]);

  // Connect socket rooms when selected deployment changes
  useEffect(() => {
    if (!selectedDep) return;

    // Join room
    socket.emit('join_deployment', selectedDep.id);

    // Listen to incoming log lines
    socket.on('log', (line: string) => {
      setSelectedDep((prev) => {
        if (!prev) return null;
        return { ...prev, logs: (prev.logs || '') + line };
      });
      // also update in deployments array
      setDeployments((prevList) =>
        prevList.map((d) => (d.id === selectedDep.id ? { ...d, logs: (d.logs || '') + line } : d))
      );
    });

    // Listen to status changes
    socket.on('status_update', (data: { id: string; status: any; logs: string }) => {
      if (data.id === selectedDep.id) {
        setSelectedDep((prev) => {
          if (!prev) return null;
          return { ...prev, status: data.status, logs: data.logs };
        });
      }
      setDeployments((prevList) =>
        prevList.map((d) => (d.id === data.id ? { ...d, status: data.status, logs: data.logs } : d))
      );
    });

    return () => {
      socket.emit('leave_deployment', selectedDep.id);
      socket.off('log');
      socket.off('status_update');
    };
  }, [selectedDep?.id]);

  const handleTriggerDeploy = async (projectId: string) => {
    try {
      const res = await api.post('/deployments/trigger', { projectId });
      setSelectedDep(res.data);
      fetchData();
    } catch (error) {
      console.error('Failed to trigger build:', error);
      alert('Error starting build pipeline.');
    }
  };

  const handleRollback = async (depId: string) => {
    if (!window.confirm('Do you want to roll back Kubernetes configurations to this specific build?')) return;
    try {
      const res = await api.post(`/deployments/${depId}/rollback`);
      setSelectedDep(res.data);
      fetchData();
    } catch (error) {
      console.error('Failed rollback:', error);
      alert('Rollback failed.');
    }
  };

  // Helper structure to map stages based on status
  const getPipelineStages = (status: string) => {
    const stages = [
      { name: 'Git Checkout', status: 'success' },
      { name: 'Docker Build', status: 'pending' },
      { name: 'Unit Testing', status: 'pending' },
      { name: 'Trivy Scan', status: 'pending' },
      { name: 'Registry Push', status: 'pending' },
      { name: 'Helm Deploy', status: 'pending' },
      { name: 'Health Check', status: 'pending' }
    ];

    if (status === 'success') {
      stages.forEach(s => s.status = 'success');
    } else if (status === 'failed') {
      // Find where we might have failed (for simple UI illustration, set middle failed, rest pending)
      stages[0].status = 'success';
      stages[1].status = 'success';
      stages[2].status = 'success';
      stages[3].status = 'failed';
    } else if (status === 'building') {
      stages[0].status = 'success';
      stages[1].status = 'active';
    } else if (status === 'testing') {
      stages[0].status = 'success';
      stages[1].status = 'success';
      stages[2].status = 'active';
    } else if (status === 'deploying') {
      stages[0].status = 'success';
      stages[1].status = 'success';
      stages[2].status = 'success';
      stages[3].status = 'success';
      stages[4].status = 'success';
      stages[5].status = 'active';
    }
    return stages;
  };

  const filteredDeps = deployments.filter(d => 
    projectFilter === '' || d.projectId === projectFilter
  );

  const downloadReport = (depId: string) => {
    api.get(`/deployments/${depId}/report`).then((res) => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(res.data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `deployment-report-${depId.substring(0,8)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }).catch(err => console.error(err));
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
      <div className="flex items-center justify-between border-b border-gray-200 dark:border-dark-border pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">CI/CD Pipeline Runs</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Trigger, monitor, and audit live container builds and Helm rollouts.</p>
        </div>
      </div>

      {/* Filter panel & Trigger Panel */}
      <div className="flex flex-wrap gap-4 items-center justify-between bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border p-4 rounded-xl">
        <div className="flex items-center gap-3">
          <ListFilter size={16} className="text-gray-400" />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="text-xs bg-gray-50 dark:bg-gray-800 dark:text-white border border-gray-300 dark:border-dark-border rounded px-3 py-1.5 focus:outline-none"
          >
            <option value="">All Connected Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Trigger Deployment Action directly */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Quick Deploy:</span>
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => handleTriggerDeploy(p.id)}
              className="bg-brand-500/10 hover:bg-brand-500 text-brand-600 hover:text-white dark:text-brand-400 dark:hover:text-white border border-brand-500/20 px-2.5 py-1 rounded text-xs font-semibold transition"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Split Layout: List on Left, Active Logs / Stepper on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Pipeline Execution Log History */}
        <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl overflow-hidden flex flex-col max-h-[600px]">
          <div className="p-4 border-b border-gray-200 dark:border-dark-border bg-gray-50/50 dark:bg-gray-800/10">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Runs List</span>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-dark-border overflow-y-auto flex-1">
            {filteredDeps.map((dep) => {
              const isSelected = selectedDep?.id === dep.id;
              return (
                <button
                  key={dep.id}
                  onClick={() => setSelectedDep(dep)}
                  className={`w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition flex flex-col gap-2 ${
                    isSelected ? 'bg-brand-500/5 border-l-4 border-brand-500 pl-3' : ''
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-bold text-gray-900 dark:text-white text-xs truncate">
                      {dep.project?.name || 'unknown'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                      dep.status === 'success' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                      dep.status === 'failed' ? 'bg-red-500/10 text-red-600 dark:text-red-400' :
                      dep.status === 'pending' || dep.status === 'building' || dep.status === 'deploying' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                      'bg-gray-500/10 text-gray-600'
                    }`}>
                      {dep.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                    <GitCommit size={12} className="shrink-0" />
                    <span className="truncate">{dep.commitHash.substring(0, 7)}</span>
                    <span>•</span>
                    <Tag size={12} className="shrink-0" />
                    <span>{dep.imageTag}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                    <Clock size={12} />
                    <span>{new Date(dep.createdAt).toLocaleTimeString()}</span>
                  </div>
                </button>
              );
            })}
            {filteredDeps.length === 0 && (
              <div className="p-8 text-center text-xs text-gray-500">
                No runs recorded in history.
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Deployment Stepper & Terminal Console */}
        <div className="lg:col-span-2 space-y-6">
          {selectedDep ? (
            <div className="space-y-6">
              
              {/* Stepper overview header */}
              <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 dark:border-dark-border pb-4">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      Build Info: {selectedDep.project?.name} ({selectedDep.imageTag})
                    </h3>
                    <p className="text-xs text-gray-500 font-mono mt-1 flex items-center gap-1">
                      <GitCommit size={14} className="text-brand-500" />
                      <span>{selectedDep.commitHash.substring(0, 10)} - "{selectedDep.commitMessage}"</span>
                    </p>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => downloadReport(selectedDep.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-dark-border text-gray-700 dark:text-white text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                      title="Download PDF Audit Report"
                    >
                      <Download size={13} />
                      <span>Report</span>
                    </button>
                    {selectedDep.status === 'success' && (
                      <button
                        onClick={() => handleRollback(selectedDep.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500 text-amber-600 hover:text-white dark:text-amber-400 dark:hover:text-white border border-amber-500/20 text-xs font-bold transition"
                      >
                        <RotateCcw size={13} />
                        <span>Rollback to this</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Pipeline visual stepper */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2">
                  {getPipelineStages(selectedDep.status).map((stage, idx) => (
                    <div key={idx} className="flex flex-col items-center text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800/20 border border-gray-100 dark:border-dark-border/40 relative">
                      {stage.status === 'success' ? (
                        <CheckCircle2 size={16} className="text-emerald-500 mb-1.5" />
                      ) : stage.status === 'failed' ? (
                        <XCircle size={16} className="text-red-500 mb-1.5" />
                      ) : stage.status === 'active' ? (
                        <Loader2 size={16} className="text-brand-500 animate-spin mb-1.5" />
                      ) : (
                        <HelpCircle size={16} className="text-gray-400 mb-1.5" />
                      )}
                      <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 block truncate w-full">
                        {stage.name}
                      </span>
                      <span className="text-[8px] text-gray-400 block mt-0.5 capitalize">
                        {stage.status === 'active' ? 'running' : stage.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Console Logs */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider pl-1">Live Action Output Console</h4>
                <Terminal 
                  logs={selectedDep.logs} 
                  isLoading={['pending', 'building', 'testing', 'deploying'].includes(selectedDep.status)} 
                />
              </div>

            </div>
          ) : (
            <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-10 text-center text-gray-500">
              Select a pipeline run on the left to inspect builds and output consoles.
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Deployments;
