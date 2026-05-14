import React, { useState, useRef, useEffect } from 'react';
import { TerminalSquare, Github, UploadCloud, X, Globe2, Activity, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Toast } from '../components/Toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';

const REGIONS = [
  { id: 'sin', name: 'Singapore', description: 'Asia Premium', flag: '🇸🇬', latency: 15, priceAdjustment: '+$4.49/mo', recommended: true, status: 'Optimal' },
  { id: 'fra', name: 'Frankfurt', description: 'Europe Core', flag: '🇩🇪', latency: 120, priceAdjustment: '+$2.49/mo', recommended: true, status: 'Optimal' },
  { id: 'nyc', name: 'New York', description: 'US East', flag: '🇺🇸', latency: 200, priceAdjustment: '+$2.99/mo', recommended: true, status: 'High Load' },
  { id: 'lax', name: 'Los Angeles', description: 'US West', flag: '🇺🇸', latency: 180, priceAdjustment: '+$2.99/mo', recommended: true, status: 'Optimal' },
  { id: 'hnd', name: 'Tokyo', description: 'Japan Premium', flag: '🇯🇵', latency: 80, priceAdjustment: '+$5.99/mo', recommended: false, status: 'Optimal' },
  { id: 'bom', name: 'Mumbai', description: 'South Asia', flag: '🇮🇳', latency: 60, priceAdjustment: '+$3.99/mo', recommended: false, status: 'Optimal' },
  { id: 'hel', name: 'Helsinki', description: 'Europe', flag: '🇫🇮', latency: 130, priceAdjustment: '+$2.49/mo', recommended: false, status: 'Optimal' },
  { id: 'lhr', name: 'London', description: 'UK', flag: '🇬🇧', latency: 110, priceAdjustment: '+$3.49/mo', recommended: false, status: 'Optimal' },
  { id: 'dfw', name: 'Dallas', description: 'Central US', flag: '🇺🇸', latency: 190, priceAdjustment: '+$2.99/mo', recommended: false, status: 'Optimal' },
  { id: 'syd', name: 'Sydney', description: 'Australia/Oceania', flag: '🇦🇺', latency: 100, priceAdjustment: '+$5.99/mo', recommended: false, status: 'Optimal' },
];

export default function Deploy() {
  const [user] = useAuthState(auth);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planParam = searchParams.get('plan');
  const cycleParam = searchParams.get('cycle') || 'monthly';
  const regionParam = searchParams.get('region');
  
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployMessage, setDeployMessage] = useState('');
  const [deployProgress, setDeployProgress] = useState(0);
  const initialRegion = REGIONS.find(r => r.id === regionParam) || REGIONS.find(r => r.name === regionParam || r.name.includes(regionParam || '')) || REGIONS[0];
  const [selectedRegion, setSelectedRegion] = useState(initialRegion);
  const [showRegionModal, setShowRegionModal] = useState(false);

  const startDeployProgress = (duration: number) => {
    setDeployProgress(0);
    const interval = 50; // update every 50ms
    const steps = duration / interval;
    let currentStep = 0;
    
    const timer = setInterval(() => {
      currentStep++;
      setDeployProgress(Math.min((currentStep / steps) * 100, 100));
      if (currentStep >= steps) {
        clearInterval(timer);
      }
    }, interval);
  };
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [isGitModalOpen, setIsGitModalOpen] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayToast = (msg: string) => {
    setToastMsg(msg);
    setShowToast(false);
    setTimeout(() => setShowToast(true), 50);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText('npx stackify deploy');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUploadClick = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    fileInputRef.current?.click();
  };

  const createAndNavigate = async (name: string) => {
    if (!user) return;
    try {
      const docRef = await addDoc(collection(db, 'projects'), {
        name,
        userId: user.uid,
        createdAt: serverTimestamp(),
        status: 'Active',
        env: 'Production',
        region: selectedRegion.id,
        plan: planParam || 'free'
      });
      
      if (planParam) {
        navigate(`/checkout/${planParam}?cycle=${cycleParam}&projectId=${docRef.id}`);
      } else {
        navigate(`/project/${docRef.id}`);
      }
    } catch (e) {
      console.error("Error creating project", e);
      // Fallback if firestore rules are not fully synced yet
      const fallbackId = `prj_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem(`project_${fallbackId}`, JSON.stringify({ name, userId: user.uid, region: selectedRegion.id }));
      if (planParam) {
        navigate(`/checkout/${planParam}?cycle=${cycleParam}&projectId=${fallbackId}`);
      } else {
        navigate(`/project/${fallbackId}`);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileCount = e.target.files.length;
      setIsDeploying(true);
      setDeployMessage(`Deploying ${fileCount} files to ${selectedRegion.name}...`);
      startDeployProgress(2500);
      setTimeout(() => {
        createAndNavigate('Local Upload Project');
      }, 2500);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const submitGitDeploy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setIsGitModalOpen(false);
    setIsDeploying(true);
    
    // Extract a nice name from the git url
    const parts = repoUrl.split('/');
    const repoName = parts[parts.length - 1].replace('.git', '') || 'Git Project';

    setDeployMessage(`Deploying ${repoName} to ${selectedRegion.name}...`);
    startDeployProgress(2500);
    
    setRepoUrl('');
    setTimeout(() => {
      createAndNavigate(`${repoName}`);
    }, 2500);
  };

  return (
    <div className="pt-32 pb-16 px-12 max-w-5xl mx-auto relative cursor-default">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="font-display text-4xl font-extrabold text-white mb-4">Deploy New Project</h1>
        <p className="text-text-muted mb-12">Connect your repository or upload your files directly to Stackify's global edge network.</p>

        {/* Region Selection Banner */}
        <div className="bg-surface border border-border-main p-6 rounded-xl mb-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
           <div>
              <div className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-2 flex items-center gap-2"><Globe2 className="w-4 h-4"/> Target Deployment Region</div>
              <div className="flex items-center gap-3">
                 <span className="text-3xl">{selectedRegion.flag}</span>
                 <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">{selectedRegion.name} <span className="text-text-muted text-sm font-normal">— {selectedRegion.description}</span></h3>
                    <div className="flex items-center gap-4 text-sm mt-1">
                       <span className="text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded">~{selectedRegion.latency}ms</span>
                       <span className="text-text-muted">{selectedRegion.status} Load</span>
                       <span className="text-primary font-medium">{selectedRegion.priceAdjustment} from base</span>
                    </div>
                 </div>
              </div>
           </div>
           <button onClick={() => setShowRegionModal(true)} className="btn btn-secondary whitespace-nowrap shrink-0">Change Region</button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div 
            onClick={() => {
              if(!user) { navigate('/login'); return; }
              setIsGitModalOpen(true);
            }}
            className="bg-surface border border-border-main hover:border-primary p-8 rounded-xl cursor-pointer transition-colors group"
          >
            <Github className="w-10 h-10 text-primary mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-xl font-bold text-white mb-2">Import Git Repository</h3>
            <p className="text-text-faint text-sm">Deploy directly from GitHub, GitLab, or Bitbucket with automatic CI/CD.</p>
          </div>

          <div 
            onClick={handleUploadClick}
            className="bg-surface border border-border-main hover:border-primary p-8 rounded-xl cursor-pointer transition-colors group"
          >
            <UploadCloud className="w-10 h-10 text-primary mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-xl font-bold text-white mb-2">Upload Directory</h3>
            <p className="text-text-faint text-sm">Select a local directory to push directly to production from your browser.</p>
          </div>
        </div>

        <div className="mt-12 bg-surface-active border border-border-light p-6 rounded-xl flex items-center gap-4 group">
          <TerminalSquare className="w-6 h-6 text-text-muted" />
          <code className="text-text-secondary text-sm font-mono flex-1 font-semibold tracking-wide">npx stackify deploy --region={selectedRegion.id}</code>
          <button 
            onClick={handleCopy}
            className={`px-4 py-2 rounded text-sm font-bold transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-primary text-white hover:bg-primary/90'}`}
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </motion.div>

      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        {...{ webkitdirectory: "", directory: "" }}
        multiple 
        onChange={handleFileChange} 
      />

      <AnimatePresence>
        {showRegionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowRegionModal(false)} />
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-surface border border-border-main rounded-xl p-6 w-full max-w-4xl relative z-10 shadow-2xl overflow-y-auto max-h-[85vh]">
                <div className="flex items-center justify-between mb-6 sticky top-0 bg-surface z-20 pb-4 border-b border-border-main">
                  <div>
                     <h2 className="text-2xl font-bold text-white">Select Deployment Region</h2>
                     <p className="text-text-muted text-sm mt-1">Pricing and latency vary by region.</p>
                  </div>
                  <button onClick={() => setShowRegionModal(false)} className="text-text-muted hover:text-white"><X className="w-6 h-6"/></button>
                </div>
                
                <h3 className="text-sm font-bold text-primary uppercase tracking-wider mb-4 flex items-center gap-2"><Zap className="w-4 h-4" /> Recommended Regions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                   {REGIONS.filter(r => r.recommended).map(region => (
                      <div 
                         key={region.id}
                         onClick={() => { setSelectedRegion(region); setShowRegionModal(false); }}
                         className={`border rounded-xl p-4 cursor-pointer transition-colors relative flex items-center gap-4 hover:bg-surface-active ${selectedRegion.id === region.id ? 'border-primary bg-primary/5' : 'border-border-light bg-surface'}`}
                      >
                         <span className="text-4xl shrink-0">{region.flag}</span>
                         <div className="flex-1 min-w-0">
                            <h4 className="text-white font-bold flex items-center gap-2">{region.name} {selectedRegion.id === region.id && <span className="bg-primary text-white text-[10px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider">Selected</span>}</h4>
                            <p className="text-text-muted text-xs truncate mb-1">{region.description}</p>
                            <div className="flex items-center gap-3 text-xs">
                               <span className="font-mono text-emerald-400">~{region.latency}ms</span>
                               <span className={region.status === 'Optimal' ? 'text-emerald-500' : 'text-orange-400'}>{region.status}</span>
                            </div>
                         </div>
                         <div className="text-right shrink-0">
                            <div className="text-white font-bold">{region.priceAdjustment}</div>
                            <div className="text-text-faint text-[10px] uppercase tracking-wider">from base plan</div>
                         </div>
                      </div>
                   ))}
                </div>

                <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider mb-4 flex items-center gap-2"><Globe2 className="w-4 h-4" /> Global Edge Locations</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                   {REGIONS.filter(r => !r.recommended).map(region => (
                      <div 
                         key={region.id}
                         onClick={() => { setSelectedRegion(region); setShowRegionModal(false); }}
                         className={`border rounded-xl p-4 cursor-pointer transition-colors relative flex flex-col hover:bg-surface-active ${selectedRegion.id === region.id ? 'border-primary bg-primary/5' : 'border-border-light bg-surface'}`}
                      >
                         <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                               <span className="text-2xl">{region.flag}</span>
                               <h4 className="text-white font-bold text-sm">{region.name}</h4>
                            </div>
                            {selectedRegion.id === region.id && <span className="bg-primary w-2 h-2 rounded-full"></span>}
                         </div>
                         <p className="text-text-muted text-xs mb-3 flex-1">{region.description}</p>
                         <div className="flex items-center justify-between mt-auto pt-3 border-t border-border-main text-xs">
                            <span className="font-mono text-emerald-400">~{region.latency}ms</span>
                            <span className="text-white font-medium">{region.priceAdjustment}</span>
                         </div>
                      </div>
                   ))}
                </div>
             </motion.div>
          </div>
        )}

        {isDeploying && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-md z-[60] flex items-center justify-center flex-col"
          >
            <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-6" />
            <h2 className="text-2xl font-bold text-white mb-2">Deploying...</h2>
            <p className="text-text-muted mb-6">{deployMessage}</p>
            <div className="w-64 bg-surface border border-border-light rounded-full h-2 overflow-hidden mb-2">
              <div className="bg-primary h-full transition-all duration-75 easelinear" style={{ width: `${deployProgress}%` }} />
            </div>
            <div className="text-xs text-text-muted font-mono">{Math.round(deployProgress)}%</div>
          </motion.div>
        )}

        {isGitModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
              onClick={() => setIsGitModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface border border-border-light rounded-2xl p-8 z-50 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Import Git Repository</h2>
                <button onClick={() => setIsGitModalOpen(false)} className="text-text-muted hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={submitGitDeploy}>
                <label className="block text-xs font-bold text-text-muted uppercase mb-2">Repository URL</label>
                <input 
                  type="url" 
                  placeholder="https://github.com/user/repo" 
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  required
                  className="w-full bg-surface-active border border-border-light text-white px-4 py-3 rounded-lg focus:outline-none focus:border-primary transition-colors mb-4" 
                />
                
                <div className="mb-6 p-4 bg-surface-active rounded-lg border border-border-light">
                   <div className="text-xs text-text-muted mb-1">Target Region</div>
                   <div className="flex items-center justify-between">
                     <span className="text-white font-medium flex items-center gap-2">{selectedRegion.flag} {selectedRegion.name}</span>
                     <button type="button" onClick={() => {setIsGitModalOpen(false); setShowRegionModal(true);}} className="text-xs text-primary font-bold hover:underline">Change</button>
                   </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsGitModalOpen(false)}
                    className="px-6 py-3 rounded-lg font-semibold text-text-muted hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-3 bg-primary hover:bg-primary/90 text-white rounded-lg font-semibold flex items-center justify-center transition-colors"
                  >
                    Deploy Repository
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Toast message={toastMsg} isVisible={showToast} onClose={() => setShowToast(false)} />
    </div>
  );
}
