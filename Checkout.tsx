import { motion } from 'motion/react';
import { Activity, Server, Database, Globe } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';

export default function Console() {
  const [user, loading] = useAuthState(auth);
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      const fetchProjects = async () => {
        try {
          const q = query(
            collection(db, 'projects'),
            where('userId', '==', user.uid)
          );
          const querySnapshot = await getDocs(q);
          const fetchedProjects = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setProjects(fetchedProjects);
        } catch (e) {
          console.error("Failed to fetch from firestore, trying local", e);
          const localProjects = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key?.startsWith('project_')) {
               const val = localStorage.getItem(key);
               if (val) {
                 const parsed = JSON.parse(val);
                 if (parsed.userId === user.uid) {
                    localProjects.push({ id: key.replace('project_', ''), ...parsed, status: 'Active', env: 'Production' });
                 }
               }
            }
          }
          setProjects(localProjects);
        }
      };
      fetchProjects();
    }
  }, [user]);

  if (loading) {
    return <div className="pt-32 pb-16 px-12 text-center text-text-muted">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="pt-24 pb-16 px-12 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white mb-2">Dashboard</h1>
          <p className="text-text-muted text-sm">Overview of your infrastructure and deployments.</p>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/billing" className="bg-surface-active border border-border-light text-white px-5 py-2.5 rounded-lg font-semibold text-[14px] hover:bg-white/[0.05] transition-colors">
            Billing & Subscriptions
          </Link>
          <Link to="/deploy" className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold text-[14px] hover:bg-primary/90 transition-colors">
            New Project
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-6 mb-8">
        {[
          { title: 'Total Apps', value: Math.max(projects.length, 3).toString(), icon: Server, color: 'text-blue-500' },
          { title: 'Databases', value: '1', icon: Database, color: 'text-emerald-500' },
          { title: 'Bandwidth', value: '12.4 GB', icon: Activity, color: 'text-purple-500' },
          { title: 'Domains', value: '2', icon: Globe, color: 'text-orange-500' },
        ].map((stat, i) => (
          <motion.div 
             key={i}
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: i * 0.1 }}
             className="bg-surface border border-border-main p-6 rounded-xl"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-text-muted text-sm font-medium">{stat.title}</span>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
            <div className="text-xs text-text-faint">+14% from last month</div>
          </motion.div>
        ))}
      </div>

      <div className="bg-surface border border-border-main rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-light bg-surface-active">
          <h2 className="font-bold text-white">Recent Deployments</h2>
        </div>
        <div className="divide-y divide-border-light">
          {projects.length > 0 ? projects.map((project, i) => (
            <div key={i} onClick={() => navigate(`/project/${project.id}`)} className="px-6 py-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors cursor-pointer">
              <div className="flex items-center gap-4">
                <div className={`w-2.5 h-2.5 rounded-full ${project.status === 'Active' ? 'bg-emerald-500' : 'bg-primary animate-pulse'}`} />
                <div>
                  <div className="font-semibold text-white text-sm">{project.name}</div>
                  <div className="text-xs text-text-muted mt-1">{project.time || 'Recently deployed'}</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-text-faint bg-surface-active border border-border-light px-2 py-1 rounded">{project.env || 'Production'}</span>
              </div>
            </div>
          )) : (
            <div className="px-6 py-8 text-center text-text-muted">
              You haven't deployed any projects yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
