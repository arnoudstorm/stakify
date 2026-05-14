import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Bot, Globe, Server } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

const OFFSETS = {
  'USA': { 'Starter': 0.50, 'Standard': 1.00, 'Premium': 2.00, 'Shared Hosting': 0.50, 'Business Hosting': 1.00, 'High Performance': 2.00, 'Basic VPS': 1.00, 'Pro VPS': 2.00, 'Enterprise Limitless': 5.00 },
  'Singapore': { 'Starter': 2.00, 'Standard': 3.00, 'Premium': 5.00, 'Shared Hosting': 2.00, 'Business Hosting': 3.00, 'High Performance': 5.00, 'Basic VPS': 3.00, 'Pro VPS': 5.00, 'Enterprise Limitless': 10.00 },
  'Tokyo': { 'Starter': 3.00, 'Standard': 5.00, 'Premium': 7.00, 'Shared Hosting': 3.00, 'Business Hosting': 5.00, 'High Performance': 7.00, 'Basic VPS': 5.00, 'Pro VPS': 8.00, 'Enterprise Limitless': 15.00 }
};

export default function Pricing() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<'discord' | 'website' | 'vps'>('discord');
  const [selectedRegion, setSelectedRegion] = useState<string>('USA');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  
  const [basePrices, setBasePrices] = useState<any>({
     "Discord Bot Hosting": { "Starter": 2.99, "Standard": 5.99, "Premium": 11.99 },
     "Website Hosting": { "Shared Hosting": 2.49, "Business Hosting": 5.99, "High Performance": 11.99 },
     "VPS Hosting (Root)": { "Basic VPS": 4.99, "Pro VPS": 9.99, "Enterprise Limitless": 19.99 }
  });

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const docRef = doc(db, 'system', 'pricing');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setBasePrices((prev: any) => ({ ...prev, ...docSnap.data() }));
        }
      } catch (e) {
        console.error("Failed to load prices", e);
      }
    };
    fetchPrices();
  }, []);

  const getPrice = (category: string, tier: string, region: string) => {
    const basePrice = basePrices[category]?.[tier] || 0;
    if (region === 'Germany/Finland') return basePrice;
    
    // Type casting to avoid ts errors with our OFFSETS map
    const offsetsForRegion = OFFSETS[region as keyof typeof OFFSETS];
    const offset = offsetsForRegion ? (offsetsForRegion[tier as keyof typeof offsetsForRegion] || 0) : 0;
    
    return basePrice + offset;
  };

  const DISCORD_BOT_PLANS = [
    { tier: 'Starter', ram: '1GB', cpu: 'Shared vCPU' },
    { tier: 'Standard', ram: '2GB', cpu: '1 vCPU', popular: true },
    { tier: 'Premium', ram: '4GB', cpu: '2 vCPU' }
  ];

  const WEBSITE_PLANS = [
    { tier: 'Shared Hosting', storage: '10GB SSD', bandwidth: 'Unlimited', ramCpu: '' },
    { tier: 'Business Hosting', storage: '25GB NVMe', ramCpu: '2GB RAM / 1 vCPU', popular: true, bandwidth: '' },
    { tier: 'High Performance', storage: '50GB NVMe', ramCpu: '4GB RAM / 2 vCPU', bandwidth: '' }
  ];

  const VPS_PLANS = [
    { tier: 'Basic VPS', ramCpu: '4GB RAM / 2 vCPU', storage: '40GB NVMe' },
    { tier: 'Pro VPS', ramCpu: '8GB RAM / 4 vCPU', storage: '80GB NVMe', popular: true },
    { tier: 'Enterprise Limitless', ramCpu: '16GB RAM / 8 vCPU', storage: '160GB NVMe' }
  ];

  const handleCategorySwitch = (category: 'discord' | 'website' | 'vps') => {
    setActiveCategory(category);
    if ((category === 'website' || category === 'vps') && selectedRegion === 'Tokyo') {
      setSelectedRegion('USA'); // Tokyo not shown for website/vps in UI selector
    }
  };

  return (
    <div className="pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-6 tracking-tight font-display">
          Simple, Transparent Pricing
        </h1>
        <p className="text-lg text-text-muted max-w-2xl mx-auto mb-8">
          Global infrastructure tailored to your needs. Select a region to see local pricing.
        </p>

        {/* Category Toggle */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
          <button 
             onClick={() => handleCategorySwitch('discord')}
             className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all ${activeCategory === 'discord' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-surface border border-border-light text-text-muted hover:text-white'}`}
          >
             <Bot className="w-5 h-5" /> Discord Bots
          </button>
          <button 
             onClick={() => handleCategorySwitch('website')}
             className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all ${activeCategory === 'website' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-surface border border-border-light text-text-muted hover:text-white'}`}
          >
             <Globe className="w-5 h-5" /> Websites
          </button>
          <button 
             onClick={() => handleCategorySwitch('vps')}
             className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all ${activeCategory === 'vps' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-surface border border-border-light text-text-muted hover:text-white'}`}
          >
             <Server className="w-5 h-5" /> VPS Hosting
          </button>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex items-center justify-center mb-8">
          <div className="inline-flex bg-surface-active p-1 rounded-xl border border-border-main p-1">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${billingCycle === 'monthly' ? 'bg-surface text-white shadow-sm border border-border-light' : 'text-text-muted hover:text-white'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-6 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${billingCycle === 'yearly' ? 'bg-primary text-white shadow-md' : 'text-text-muted hover:text-white'}`}
            >
              Yearly <span className="bg-white/20 text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">Save 16%</span>
            </button>
          </div>
        </div>

        {/* Region Selector */}
        <div className="inline-flex flex-wrap items-center justify-center gap-2 bg-surface p-2 rounded-xl border border-border-main">
           {(activeCategory === 'discord' ? ['Germany/Finland', 'USA', 'Singapore', 'Tokyo'] : ['Germany/Finland', 'USA', 'Singapore']).map(region => (
              <button 
                 key={region}
                 onClick={() => setSelectedRegion(region)}
                 className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${selectedRegion === region ? 'bg-surface-active text-white border-b-2 border-primary' : 'text-text-muted hover:bg-surface-active hover:text-white'}`}
              >
                 {region}
              </button>
           ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div 
           key={activeCategory + selectedRegion}
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           exit={{ opacity: 0, y: -20 }}
           transition={{ duration: 0.2 }}
           className="grid md:grid-cols-3 gap-8"
        >
          {activeCategory === 'discord' && DISCORD_BOT_PLANS.map((plan) => {
            const monthlyPrice = getPrice("Discord Bot Hosting", plan.tier, selectedRegion);
            const price = billingCycle === 'yearly' ? (monthlyPrice * 10) : monthlyPrice;
            const originalYearlyPrice = monthlyPrice * 12;
            return (
              <div
                key={plan.tier}
                className={`bg-surface rounded-2xl p-8 border relative flex flex-col ${plan.popular ? 'border-primary shadow-2xl shadow-primary/20' : 'border-border-main hover:border-border-light'}`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full">
                    MOST POPULAR
                  </div>
                )}
                <div className="mb-4">
                    <h3 className="text-xl font-bold text-white">{plan.tier} Plan</h3>
                </div>
                
                <div className="mb-8">
                  <div className="flex items-end gap-1">
                    <span className="text-4xl font-black text-white">${price.toFixed(2)}</span>
                    <span className="text-text-muted mb-1">/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>
                  </div>
                  {billingCycle === 'yearly' && (
                    <div className="text-sm font-medium mt-2 text-emerald-400">
                       <span className="line-through text-text-faint mr-2">${originalYearlyPrice.toFixed(2)}</span>
                       Save ${(originalYearlyPrice - price).toFixed(2)}/year
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <ul className="space-y-3 mb-8">
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        <strong>{plan.ram}</strong> High-Speed RAM
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        {plan.cpu}
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        Always On (99.9% SLA)
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        Automated Backups
                      </li>
                  </ul>
                </div>

                <button 
                  onClick={() => navigate(`/deploy?plan=discord-${plan.tier.toLowerCase()}&region=${selectedRegion}&cycle=${billingCycle}`)}
                  className={`w-full py-3 rounded-lg font-bold transition-all ${
                    plan.popular 
                      ? 'bg-primary text-white hover:bg-primary/90' 
                      : 'bg-surface-active text-white border border-border-light hover:bg-white/[0.05]'
                  }`}
                >
                  Deploy Now
                </button>
              </div>
            );
          })}

          {activeCategory === 'website' && WEBSITE_PLANS.map((plan) => {
            const monthlyPrice = getPrice("Website Hosting", plan.tier, selectedRegion);
            const price = billingCycle === 'yearly' ? (monthlyPrice * 10) : monthlyPrice;
            const originalYearlyPrice = monthlyPrice * 12;
            return (
              <div
                key={plan.tier}
                className={`bg-surface rounded-2xl p-8 border relative flex flex-col ${plan.popular ? 'border-primary shadow-2xl shadow-primary/20' : 'border-border-main hover:border-border-light'}`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full">
                    RECOMMENDED
                  </div>
                )}
                <div className="mb-4">
                    <h3 className="text-xl font-bold text-white">{plan.tier}</h3>
                </div>
                
                <div className="mb-8">
                  <div className="flex items-end gap-1">
                    <span className="text-4xl font-black text-white">${price.toFixed(2)}</span>
                    <span className="text-text-muted mb-1">/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>
                  </div>
                  {billingCycle === 'yearly' && (
                    <div className="text-sm font-medium mt-2 text-emerald-400">
                       <span className="line-through text-text-faint mr-2">${originalYearlyPrice.toFixed(2)}</span>
                       Save ${(originalYearlyPrice - price).toFixed(2)}/year
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <ul className="space-y-3 mb-8">
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        <strong>{plan.storage}</strong>
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        {plan.bandwidth ? `${plan.bandwidth} Bandwidth` : plan.ramCpu}
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        Global Edge CDN
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        Free SSL Certificates
                      </li>
                  </ul>
                </div>

                <button 
                  onClick={() => navigate(`/deploy?plan=web-${plan.tier.replace(' ','-').toLowerCase()}&region=${selectedRegion}&cycle=${billingCycle}`)}
                  className={`w-full py-3 rounded-lg font-bold transition-all ${
                    plan.popular 
                      ? 'bg-primary text-white hover:bg-primary/90' 
                      : 'bg-surface-active text-white border border-border-light hover:bg-white/[0.05]'
                  }`}
                >
                  Start Project
                </button>
              </div>
            );
          })}

          {activeCategory === 'vps' && VPS_PLANS.map((plan) => {
            const monthlyPrice = getPrice("VPS Hosting (Root)", plan.tier, selectedRegion);
            const price = billingCycle === 'yearly' ? (monthlyPrice * 10) : monthlyPrice;
            const originalYearlyPrice = monthlyPrice * 12;
            return (
              <div
                key={plan.tier}
                className={`bg-surface rounded-2xl p-8 border relative flex flex-col ${plan.popular ? 'border-primary shadow-2xl shadow-primary/20' : 'border-border-main hover:border-border-light'}`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full">
                    RECOMMENDED
                  </div>
                )}
                <div className="mb-4">
                    <h3 className="text-xl font-bold text-white">{plan.tier}</h3>
                </div>
                
                <div className="mb-8">
                  <div className="flex items-end gap-1">
                    <span className="text-4xl font-black text-white">${price.toFixed(2)}</span>
                    <span className="text-text-muted mb-1">/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>
                  </div>
                  {billingCycle === 'yearly' && (
                    <div className="text-sm font-medium mt-2 text-emerald-400">
                       <span className="line-through text-text-faint mr-2">${originalYearlyPrice.toFixed(2)}</span>
                       Save ${(originalYearlyPrice - price).toFixed(2)}/year
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <ul className="space-y-3 mb-8">
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        <strong>{plan.storage}</strong>
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        {plan.ramCpu}
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        Full Root Access
                      </li>
                      <li className="flex items-start gap-3 text-sm text-text-secondary">
                        <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                        Dedicated IPv4
                      </li>
                  </ul>
                </div>

                <button 
                  onClick={() => navigate(`/deploy?plan=vps-${plan.tier.replace(' ','-').toLowerCase()}&region=${selectedRegion}&cycle=${billingCycle}`)}
                  className={`w-full py-3 rounded-lg font-bold transition-all ${
                    plan.popular 
                      ? 'bg-primary text-white hover:bg-primary/90' 
                      : 'bg-surface-active text-white border border-border-light hover:bg-white/[0.05]'
                  }`}
                >
                  Deploy VPS
                </button>
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
