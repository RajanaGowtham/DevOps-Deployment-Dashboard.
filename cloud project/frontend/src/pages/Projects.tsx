import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { 
  Plus, 
  GitBranch, 
  Trash2, 
  Play, 
  Search, 
  X,
  ExternalLink,
  Cpu
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Project {
  id: string;
  name: string;
  repoUrl: string;
  branch: string;
  dockerfilePath: string;
  helmPath: string;
  status: 'idle' | 'deploying' | 'healthy' | 'unhealthy' | 'failed';
  createdAt: string;
}

const Projects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [dockerfilePath, setDockerfilePath] = useState('./Dockerfile');
  const [helmPath, setHelmPath] = useState('./helm');
  const [error, setError] = useState('');

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/projects', {
        name,
        repoUrl,
        branch,
        dockerfilePath,
        helmPath
      });
      setShowModal(false);
      resetForm();
      fetchProjects();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create project.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to disconnect this repository?')) return;
    try {
      await api.delete(`/projects/${id}`);
      fetchProjects();
    } catch (err) {
      console.error('Error deleting project:', err);
    }
  };

  const handleTriggerDeploy = async (projectId: string) => {
    try {
      const res = await api.post('/deployments/trigger', { projectId });
      // Redirect to deployments and set target in search/filter
      navigate(`/deployments?id=${res.data.id}`);
    } catch (err) {
      console.error('Error triggering deploy:', err);
      alert('Failed to trigger deployment pipeline.');
    }
  };

  const resetForm = () => {
    setName('');
    setRepoUrl('');
    setBranch('main');
    setDockerfilePath('./Dockerfile');
    setHelmPath('./helm');
    setError('');
  };

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.repoUrl.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Connected Projects</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Integrate, audit, and deploy source repositories.</p>
        </div>
        
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-lg shadow-brand-500/20 transition duration-200 text-sm w-fit"
        >
          <Plus size={16} />
          <span>Connect Repository</span>
        </button>
      </div>

      {/* Filter and search */}
      <div className="relative max-w-md">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
          <Search size={16} />
        </span>
        <input
          type="text"
          placeholder="Search repositories..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-card dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
        />
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <div
            key={project.id}
            className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl shadow-sm hover:shadow-md transition duration-200 p-5 flex flex-col justify-between space-y-4"
          >
            {/* Header info */}
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white truncate" title={project.name}>
                  {project.name}
                </h3>
                <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  project.status === 'healthy' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                  project.status === 'deploying' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 animate-pulse' :
                  project.status === 'failed' ? 'bg-red-500/10 text-red-600 dark:text-red-400' :
                  'bg-gray-500/10 text-gray-500'
                }`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    project.status === 'healthy' ? 'bg-emerald-500' :
                    project.status === 'deploying' ? 'bg-amber-500' :
                    project.status === 'failed' ? 'bg-red-500' : 'bg-gray-500'
                  }`} />
                  {project.status}
                </span>
              </div>
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-brand-500 flex items-center gap-1 mt-1.5 truncate"
              >
                <GitBranch size={12} className="shrink-0" />
                <span className="truncate">{project.repoUrl}</span>
                <ExternalLink size={10} className="shrink-0" />
              </a>
            </div>

            {/* Path Configurations */}
            <div className="bg-gray-50 dark:bg-gray-800/20 border border-gray-100 dark:border-dark-border/40 rounded-lg p-3 space-y-2 text-xs text-gray-500">
              <div className="flex items-center justify-between">
                <span>Branch:</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300 font-mono bg-gray-200/50 dark:bg-gray-800 px-1 py-0.5 rounded">
                  {project.branch}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Dockerfile:</span>
                <span className="font-mono text-gray-700 dark:text-gray-300">{project.dockerfilePath}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Helm Path:</span>
                <span className="font-mono text-gray-700 dark:text-gray-300">{project.helmPath}</span>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-dark-border/40">
              <button
                onClick={() => handleTriggerDeploy(project.id)}
                disabled={project.status === 'deploying'}
                className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-md shadow-brand-500/10"
              >
                <Play size={12} />
                <span>Deploy Now</span>
              </button>

              <button
                onClick={() => handleDelete(project.id)}
                className="p-2 rounded-lg border border-red-200 dark:border-red-900/30 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-700 transition"
                title="Disconnect repository"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {filteredProjects.length === 0 && (
          <div className="col-span-full bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-10 text-center text-gray-500">
            No projects found. Connect your first repository above!
          </div>
        )}
      </div>

      {/* Connect Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-dark-border flex items-center justify-between bg-gray-50 dark:bg-dark-card">
              <h3 className="font-bold text-gray-900 dark:text-white">Connect GitHub Repository</h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-500"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 p-3 rounded-lg text-xs font-semibold">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. auth-service"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  Git Repository URL
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://github.com/org/repo.git"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                    Branch Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="main"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                    Dockerfile Path
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="./Dockerfile"
                    value={dockerfilePath}
                    onChange={(e) => setDockerfilePath(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  Helm Chart Path
                </label>
                <input
                  type="text"
                  required
                  placeholder="./helm"
                  value={helmPath}
                  onChange={(e) => setHelmPath(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-dark-border bg-transparent dark:text-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-dark-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-lg shadow-brand-500/10"
                >
                  Register Repository
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Projects;
