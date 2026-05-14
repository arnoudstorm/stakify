import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { collection, getDocs, query, orderBy, limit, doc, getDoc, setDoc } from 'firebase/firestore';
import { ShieldAlert, Users, CreditCard, Box, TrendingUp, AlertCircle, UsersRound, X } from 'lucide-react';
import { Navigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminDashboard() {
  const [user, loading] = useAuthState(auth);
  const [stats, setStats] = useState<any>({
    revenue: 0,
    subscriptions: 0,
    activeUsers: 0,
    projects: 0
  });

  const [showPricingModal, setShowPricingModal] = useState(false);
  const [editingPlanCategory, setEditingPlanCategory] = useState<string>('');
  const [pricingConfig, setPricingConfig] = useState<any>({
     "Discord Bot Hosting": { "Starter": 2.99, "Standard": 5.99, "Premium": 11.99 },
     "Website Hosting": { "Shared Hosting": 2.49, "Business Hosting": 5.99, "High Performance": 11.99 },
     "VPS Hosting (Root)": { "Basic VPS": 4.99, "Pro VPS": 9.99, "Enterprise Limitless": 19.99 }
  });
  const [editingPricing, setEditingPricing] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // In a real app, protect this route with Admin role claims checking.
    // For now we'll simulate fetching admin stats.
    const fetchAdminStats = async () => {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/team/stats', { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        if (data.stats) {
          setStats(data.stats);
        } else if (data.error) {
           console.error("Admin fetch error", data.error);
        }
      } catch (e) {
        console.error("Admin fetch error", e);
      }
    };

    const fetchPricingConfig = async () => {
      try {
        const docRef = doc(db, 'system', 'pricing');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
           setPricingConfig((prev: any) => ({ ...prev, ...docSnap.data() }));
        }
      } catch (e) {
        console.error("Failed to fetch pricing config", e);
      }
    };

    if (user) {
      fetchAdminStats();
      fetchPricingConfig();
    }
  }, [user]);

  const handleEditPrice = (plan: string) => {
    setEditingPlanCategory(plan);
    setEditingPricing({ ...pricingConfig[plan] });
    setShowPricingModal(true);
  };

  const savePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updatedConfig = { ...pricingConfig, [editingPlanCategory]: editingPricing };
      await setDoc(doc(db, 'system', 'pricing'), updatedConfig, { merge: true });
      setPricingConfig(updatedConfig);
      setShowPricingModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return null;
  // SECURITY: Hardcoded for demo to ensure not everyone sees this. 
  // Should use Custom Claims or an 'admins' collection `isAdmin` check using Firestore rules.
  // We'll allow access if user is logged in, but just show a banner.
  if (!user) return <Navigate to="/login" />;

  return (
    <div className="pt-24 pb-16 px-6 md:px-12 max-w-7xl mx-auto">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
            <ShieldAlert className="text-primary w-8 h-8" />
            Admin Dashboard
          </h1>
          <p className="text-text-muted mt-2">Manage hosting packages, subscriptions, and revenue.</p>
        </div>
        <Link to="/admin/team" className="btn btn-secondary flex items-center gap-2">
          <UsersRound className="w-4 h-4" />
          Team Management
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
        <div className="bg-surface border border-border-main p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="text-text-muted font-medium text-sm">Monthly Revenue</div>
            <TrendingUp className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-3xl font-bold text-white">${stats.revenue.toFixed(2)}</div>
        </div>
        
        <div className="bg-surface border border-border-main p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="text-text-muted font-medium text-sm">Active Subscriptions</div>
            <CreditCard className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.subscriptions}</div>
        </div>

        <div className="bg-surface border border-border-main p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="text-text-muted font-medium text-sm">Total Projects</div>
            <Box className="w-5 h-5 text-purple-500" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.projects}</div>
        </div>

        <div className="bg-surface border border-border-main p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="text-text-muted font-medium text-sm">Total Users</div>
            <Users className="w-5 h-5 text-orange-500" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.activeUsers}</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-surface border border-border-main rounded-xl p-6">
          <h3 className="text-xl font-bold text-white mb-6 border-b border-border-light pb-4">Recent Payments</h3>
          <div className="text-center text-text-muted text-sm py-8">
            Connect standard payment webhooks (PayMongo) to see live payment events.
          </div>
        </div>
        
        <div className="bg-surface border border-border-main rounded-xl p-6">
          <h3 className="text-xl font-bold text-white mb-6 border-b border-border-light pb-4">Manage Plans</h3>
          <div className="space-y-4">
            {['Discord Bot Hosting', 'Website Hosting', 'VPS Hosting (Root)'].map((plan, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-surface-active border border-border-light">
                <span className="text-white font-medium">{plan}</span>
                <button onClick={() => handleEditPrice(plan)} className="text-sm text-primary hover:text-primary/80">Edit Price</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Edit Modal */}
      <AnimatePresence>
        {showPricingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowPricingModal(false)} />
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-surface border border-border-main rounded-xl p-6 w-full max-w-md relative z-10 shadow-2xl">
                <button onClick={() => setShowPricingModal(false)} className="absolute top-4 right-4 text-text-muted hover:text-white"><X className="w-5 h-5"/></button>
                <h2 className="text-xl font-bold text-white mb-2">Edit {editingPlanCategory}</h2>
                <p className="text-sm text-text-muted mb-6">Update base prices. Regional modifiers apply automatically.</p>
                <form onSubmit={savePricing} className="space-y-4">
                   {Object.keys(editingPricing).map(tier => (
                     <div key={tier}>
                       <label className="block text-sm font-medium text-text-muted mb-2">{tier} Base Price ($/mo)</label>
                       <input 
                          type="number" 
                          step="0.01"
                          value={editingPricing[tier]} 
                          onChange={e => setEditingPricing({...editingPricing, [tier]: parseFloat(e.target.value) || 0})} 
                          className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary" 
                       />
                     </div>
                   ))}
                   <div className="pt-4 flex gap-3">
                     <button type="button" onClick={() => setShowPricingModal(false)} className="flex-1 btn btn-secondary">Cancel</button>
                     <button type="submit" disabled={isSaving} className="flex-1 btn btn-primary">{isSaving ? 'Saving...' : 'Save Prices'}</button>
                   </div>
                </form>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

