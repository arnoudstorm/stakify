import { useState, useEffect } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Terminal, Folder, Settings, Activity, ArrowLeft, RefreshCw, CheckCircle2, Copy, Globe, Plus, Trash2 } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function ProjectDashboard() {
  const { id } = useParams();
  const [user, loading] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState('console');
  const [projectData, setProjectData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const [deployStatus, setDeployStatus] = useState('Building');
  const [envVars, setEnvVars] = useState([{ key: '', value: '' }]);
  
  useEffect(() => {
    if (user && id) {
      const fetchProject = async () => {
        try {
          const docRef = doc(db, 'projects', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProjectData({ id: docSnap.id, ...docSnap.data() });
          } else {
            // Local fallback for simulation
            const storedParams = localStorage.getItem(`project_${id}`);
            if (storedParams) {
               setProjectData(JSON.parse(storedParams));
            }
          }
        } catch (e) {
            console.error(e);
            // Local fallback for simulation
            const storedParams = localStorage.getItem(`project_${id}`);
            if (storedParams) {
               setProjectData(JSON.parse(storedParams));
            }
        } finally {
          setIsLoading(false);
          
          // Simulate some build logs
          setTimeout(() => setLogs(l => [...l, '[System] Initializing build environment...']), 500);
          setTimeout(() => setLogs(l => [...l, '[System] Fetching dependencies...']), 1500);
          setTimeout(() => setLogs(l => [...l, '[Build] Compiling project...']), 2500);
          setTimeout(() => setLogs(l => [...l, '[Build] Build successful. Starting application...']), 3500);
          setTimeout(() => {
            setLogs(l => [...l, '[App] Server listening on port 3000']);
            setDeployStatus('Running');
          }, 4000);
        }
      };
      fetchProject();
    }
  }, [user, id]);

  if (loading) return <div className="pt-32 pb-16 px-12 text-center text-text-muted">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (isLoading) return <div className="pt-32 pb-16 px-12 text-center text-text-muted">Loading project data...</div>;

  const projectUrl = `https://${projectData?.name?.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'demo-project'}.stackify.app`;

  return (
    <div className="pt-24 pb-16 px-12 max-w-7xl mx-auto flex flex-col h-screen">
      <div className="flex items-center gap-4 mb-8">
        <Link to="/console" className="p-2 border border-border-light rounded-lg hover:bg-surface-active transition-colors text-text-muted">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-3">
            {projectData?.name || 'Loading Project...'}
            <span className="bg-emerald-500/10 text-emerald-500 text-xs px-2 py-1 rounded-full font-semibold border border-emerald-500/20 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Active
            </span>
          </h1>
          <a href={projectUrl} target="_blank" rel="noreferrer" className="text-text-muted text-sm hover:text-primary transition-colors flex items-center gap-2 mt-1">
            {projectUrl} <Copy className="w-3 h-3 cursor-pointer" onClick={(e) => { e.preventDefault(); navigator.clipboard.writeText(projectUrl); }}/>
          </a>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6 border-b border-border-main pb-px">
        {[
          { id: 'console', label: 'Console', icon: Terminal },
          { id: 'files', label: 'Files', icon: Folder },
          { id: 'metrics', label: 'Metrics', icon: Activity },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === tab.id 
                ? 'border-primary text-primary' 
                : 'border-transparent text-text-muted hover:text-white'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 bg-surface border border-border-main rounded-xl overflow-hidden shadow-2xl shadow-black/50 relative">
        {activeTab === 'console' && (
          <div className="h-full bg-[#0d1117] font-mono text-sm p-4 overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between mb-4 border-b border-border-main pb-2">
              <span className="text-text-faint text-xs">Terminal / Build Output</span>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${deployStatus === 'Running' ? 'bg-emerald-500' : deployStatus === 'Failed' ? 'bg-red-500' : 'bg-primary animate-pulse'}`} />
                  <span className="text-xs text-text-muted">{deployStatus}</span>
                </div>
                <button className="text-text-muted hover:text-white"><RefreshCw className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-1">
              {logs.map((log, i) => (
                <div key={i} className={`flex items-start gap-2 ${log.includes('[Error]') ? 'text-red-400' : 'text-text-muted'}`}>
                  <span className="text-text-faint opacity-50 shrink-0 select-none">
                    {new Date().toISOString().split('T')[1].slice(0, -1)}
                  </span>
                  <span className={log.includes('[Build] Build successful') ? 'text-emerald-400' : ''}>{log}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-text-faint">
              <span className="text-primary animate-pulse">▶</span>
              <input type="text" disabled className="bg-transparent outline-none flex-1 font-mono text-sm" placeholder="Application is running..." />
            </div>
          </div>
        )}

        {activeTab === 'files' && (
          <div className="p-6">
            <h3 className="text-white font-semibold mb-4">File Explorer</h3>
            <div className="bg-surface-active border border-border-light rounded-lg overflow-hidden">
              <div className="px-4 py-2 bg-[#1a1f24] border-b border-border-light text-xs font-semibold text-text-faint flex items-center gap-4">
                <span className="flex-1">Name</span>
                <span className="w-24">Size</span>
                <span className="w-32">Last Modified</span>
              </div>
              {[
                { name: 'src/', isDir: true, size: '--', date: 'Just now' },
                { name: 'public/', isDir: true, size: '--', date: 'Just now' },
                { name: 'package.json', isDir: false, size: '1.2 KB', date: 'Just now' },
                { name: 'README.md', isDir: false, size: '4.5 KB', date: 'Just now' },
              ].map((f, i) => (
                <div key={i} className="px-4 py-3 flex items-center gap-4 hover:bg-white/[0.02] cursor-pointer text-sm border-b border-border-light/50 last:border-none">
                  <div className="flex-1 flex items-center gap-3">
                    <Folder className={`w-4 h-4 ${f.isDir ? 'text-blue-400 fill-blue-400/20' : 'text-text-muted'}`} />
                    <span className={f.isDir ? 'text-blue-300 font-medium' : 'text-text-secondary'}>{f.name}</span>
                  </div>
                  <div className="w-24 text-text-faint">{f.size}</div>
                  <div className="w-32 text-text-faint">{f.date}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'metrics' && (
          <div className="p-6 h-full flex flex-col max-w-4xl">
             <h3 className="text-white font-semibold mb-4">Real-time Metrics</h3>
             <div className="grid grid-cols-2 gap-4 flex-1">
               <div className="bg-surface-active border border-border-light rounded-xl p-6 flex flex-col justify-between">
                 <div>
                   <div className="text-text-muted text-sm font-medium mb-1">CPU Usage</div>
                   <div className="text-3xl font-bold text-white mb-2">12.4%</div>
                 </div>
                 <div className="h-32 flex items-end gap-1">
                   {[40, 20, 60, 30, 80, 50, 40, 90, 30, 40, 20].map((h, i) => (
                     <div key={i} className="flex-1 bg-primary/20 rounded-t-sm" style={{ height: `${h}%` }}>
                       <div className="bg-primary w-full h-1 rounded-t-sm" />
                     </div>
                   ))}
                 </div>
               </div>
               <div className="bg-surface-active border border-border-light rounded-xl p-6 flex flex-col justify-between">
                 <div>
                   <div className="text-text-muted text-sm font-medium mb-1">Memory Usage</div>
                   <div className="text-3xl font-bold text-white mb-2">142 MB</div>
                 </div>
                 <div className="h-32 flex items-end gap-1">
                   {[30, 35, 40, 38, 45, 50, 48, 55, 60, 58, 62].map((h, i) => (
                     <div key={i} className="flex-1 bg-purple-500/20 rounded-t-sm" style={{ height: `${h}%` }}>
                       <div className="bg-purple-500 w-full h-1 rounded-t-sm" />
                     </div>
                   ))}
                 </div>
               </div>
               <div className="bg-surface-active border border-border-light rounded-xl p-6 flex flex-col justify-center items-center col-span-2">
                 <Globe className="w-8 h-8 text-primary mb-3" />
                 <div className="text-white font-semibold">Active Connections: 4</div>
                 <div className="text-text-muted text-sm text-center max-w-sm mt-2">Serving requests from global edge network nodes.</div>
               </div>
             </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-6">
            <h3 className="text-white font-semibold mb-4">Project Settings</h3>
            <div className="space-y-6 max-w-2xl">
              <div>
                <label className="block text-sm font-semibold text-text-muted mb-2">Project Name</label>
                <input type="text" className="w-full bg-surface-active border border-border-light rounded-lg px-4 py-2 text-white" defaultValue={projectData?.name} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-muted mb-2">Build Command</label>
                <input type="text" className="w-full bg-surface-active border border-border-light rounded-lg px-4 py-2 text-white font-mono text-sm" defaultValue="npm run build" />
              </div>
              
              <div className="pt-4 border-t border-border-main">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-white font-semibold">Environment Variables</h4>
                  <button 
                    onClick={() => setEnvVars([...envVars, { key: '', value: '' }])}
                    className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Variable
                  </button>
                </div>
                <div className="space-y-3">
                  {envVars.map((envVar, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <input 
                        type="text" 
                        placeholder="KEY"
                        className="flex-1 bg-surface-active border border-border-light rounded-lg px-4 py-2 text-white font-mono text-sm"
                        value={envVar.key}
                        onChange={(e) => {
                          const newVars = [...envVars];
                          newVars[index].key = e.target.value;
                          setEnvVars(newVars);
                        }}
                      />
                      <input 
                        type="text" 
                        placeholder="VALUE"
                        className="flex-1 bg-surface-active border border-border-light rounded-lg px-4 py-2 text-white font-mono text-sm"
                        value={envVar.value}
                        onChange={(e) => {
                          const newVars = [...envVars];
                          newVars[index].value = e.target.value;
                          setEnvVars(newVars);
                        }}
                      />
                      <button 
                        onClick={() => {
                          const newVars = envVars.filter((_, i) => i !== index);
                          setEnvVars(newVars);
                        }}
                        className="p-2 text-text-muted hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors border border-transparent"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {envVars.length === 0 && (
                    <div className="text-sm text-text-muted text-center py-4 bg-surface-active rounded-lg border border-border-light border-dashed">
                      No environment variables defined.
                    </div>
                  )}
                  <button className="mt-4 bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors">
                    Save Variables
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-border-main">
                <button className="text-red-500 border border-red-500/30 hover:bg-red-500/10 px-4 py-2 rounded-lg font-semibold transition-colors">
                  Delete Project
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
