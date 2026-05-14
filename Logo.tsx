import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Shield, Zap, Bot, TerminalSquare, Globe, ChevronDown } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Toast } from '../components/Toast';

const REGIONS = [
  { id: 'global', name: 'Global (US)', currency: '$', rate: 1, symbolPosition: 'prefix' },
  { id: 'eu', name: 'Europe', currency: '€', rate: 0.92, symbolPosition: 'prefix' },
  { id: 'in', name: 'India', currency: '₹', rate: 83, symbolPosition: 'prefix' },
];

const PLANS = [
  {
    name: 'Freebie',
    description: 'Perfect for testing and small hobby bots.',
    basePrice: 0,
    features: ['1 Discord Bot', '100MB RAM', '500MB Storage', 'Community Support', 'Basic DDoS Protection'],
    buttonText: 'Start Free',
    color: 'outline',
    target: '/deploy'
  },
  {
    name: 'Bot Master',
    description: 'Sweet spot for growing communities and bots.',
    basePrice: 3.99,
    features: ['3 Discord Bots', '1GB RAM', '5GB NVMe Storage', 'Priority Support', 'Advanced DDoS Protection', 'Always On'],
    buttonText: 'Deploy Now',
    color: 'primary',
    target: '/deploy'
  },
  {
    name: 'Web Pro',
    description: 'Host websites, APIs, and heavy discord bots.',
    basePrice: 9.99,
    features: ['Unlimited Bots', '4GB RAM', '20GB NVMe Storage', 'Web Hosting Allowed', 'Dedicated IP Option', '24/7 Priority Support'],
    buttonText: 'Go Pro',
    color: 'outline',
    target: '/deploy'
  }
];

export default function Home() {
  const [selectedRegion, setSelectedRegion] = useState(REGIONS[0]);
  const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isToastVisible, setIsToastVisible] = useState(false);
  const navigate = useNavigate();

  const handleRegionSelect = (region: typeof REGIONS[0]) => {
    setSelectedRegion(region);
    setIsRegionDropdownOpen(false);
    setToastMessage(`Prices updated for ${region.name} region`);
    setIsToastVisible(true);
  };

  const formatPrice = (basePrice: number) => {
    if (basePrice === 0) return '0';
    const converted = basePrice * selectedRegion.rate;
    if (selectedRegion.id === 'in') {
      return Math.round(converted).toString();
    }
    return converted.toFixed(2);
  };

  return (
    <>
      {/* Hero Section */}
      <section className="pt-32 pb-16 px-12 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10 pt-16">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-display text-5xl md:text-[56px] font-extrabold tracking-tight leading-none mb-4 text-white"
          >
            Deploy globally in seconds.
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-[18px] text-text-muted max-w-[600px] mx-auto leading-[1.6] mb-10"
          >
            High-performance Discord bot and web hosting. Pay for what you use with region-optimized pricing for every developer.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link to="/deploy" className="w-full sm:w-auto h-12 px-6 bg-primary text-white rounded-lg font-semibold text-[15px] hover:bg-primary/90 transition-all flex items-center justify-center gap-2">
              <TerminalSquare className="w-5 h-5" />
              Deploy Free
            </Link>
            <a href="#pricing" className="w-full sm:w-auto h-12 px-6 border border-border-light text-white rounded-lg font-semibold text-[15px] flex items-center justify-center hover:bg-surface transition-all">
              View Pricing
            </a>
          </motion.div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="py-24 px-12 border-y border-border-faint bg-background relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold mb-4 text-white">Built for Developers</h2>
            <p className="text-text-muted max-w-2xl mx-auto">Everything you need to keep your projects running smoothly, 24/7.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Bot, title: 'Bot Optimized', desc: 'Pre-configured environments for Node.js, Python, and Go discord bots.' },
              { icon: Shield, title: 'DDoS Protection', desc: 'Enterprise-grade mitigation included on all plans to keep you online.' },
              { icon: Zap, title: 'Instant Deployment', desc: 'Push your code via Git or CLI and we handle the rest in seconds.' }
            ].map((feature, i) => (
               <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="p-8 rounded-[16px] border border-border-main bg-surface"
              >
                <div className="w-12 h-12 rounded-lg bg-surface-active flex items-center justify-center mb-6 border border-border-light">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-[18px] font-bold mb-3 text-white">{feature.title}</h3>
                <p className="text-[14px] text-text-faint leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 px-12 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between mb-16 gap-8 text-center md:text-left">
            <div>
              <h2 className="font-display text-4xl md:text-[40px] font-extrabold mb-4 tracking-tight">Pricing</h2>
              <p className="text-text-muted max-w-md">Choose the region you are buying from to see localized pricing adjusted for purchasing power.</p>
            </div>
            
            {/* Region Selector */}
            <div className="relative">
              <label className="block text-[12px] font-bold text-text-muted uppercase tracking-[1px] mb-2 md:text-right">Select Billing Region</label>
              <button 
                onClick={() => setIsRegionDropdownOpen(!isRegionDropdownOpen)}
                className="flex items-center gap-3 px-5 py-3 h-[48px] bg-surface rounded-lg border border-border-main hover:border-primary/50 transition-colors min-w-[200px] justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-[14px] text-white">{selectedRegion.name}</span>
                </div>
                <ChevronDown className="w-4 h-4 text-text-faint" />
              </button>
              
              {isRegionDropdownOpen && (
                <div className="absolute top-full my-2 right-0 w-full bg-surface border border-border-light rounded-lg overflow-hidden z-20 shadow-2xl">
                  {REGIONS.map(region => (
                    <button
                      key={region.id}
                      className={`w-full text-left px-5 py-3 hover:bg-surface-active transition-colors flex items-center justify-between cursor-pointer ${selectedRegion.id === region.id ? 'bg-surface-active border-l-2 border-primary' : 'border-l-2 border-transparent'}`}
                      onClick={() => handleRegionSelect(region)}
                    >
                      <span className="font-semibold text-[14px] text-white">{region.name}</span>
                      <span className="text-text-faint font-mono text-[13px]">{region.currency}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8 items-stretch">
            {PLANS.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`relative rounded-[16px] p-8 border flex flex-col transition-colors duration-200 ${
                  plan.color === 'primary' ? 'card-active' : 'bg-surface border-border-main hover:border-border-light'
                }`}
              >
                <h3 className="text-[12px] uppercase tracking-[2px] text-primary mb-2 font-bold">{plan.name}</h3>
                
                <div className="mb-1 flex items-end gap-1">
                  <span className="text-[40px] font-bold text-white leading-none">
                     {selectedRegion.symbolPosition === 'prefix' && selectedRegion.currency}
                     {formatPrice(plan.basePrice)}
                     {selectedRegion.symbolPosition === 'suffix' && selectedRegion.currency}
                  </span>
                  <span className="text-[16px] font-normal text-text-faint pb-1">/mo</span>
                </div>
                
                <p className="text-[14px] text-text-faint mb-6">
                  {plan.description}
                </p>

                <ul className="flex-1 space-y-3 mb-8">
                  {plan.features.map(feature => (
                    <li key={feature} className="flex items-center gap-3">
                      <span className="text-primary font-bold text-[14px] leading-none">✓</span>
                      <span className="text-[14px] text-text-secondary">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button 
                  onClick={() => navigate(plan.target)}
                  className={`h-12 w-full rounded-lg font-semibold text-[15px] flex items-center justify-center transition-colors cursor-pointer ${
                  plan.color === 'primary' ? 'bg-primary text-white hover:bg-primary/90' : 'border border-border-light text-white hover:bg-border-light/50'
                }`}>
                  {plan.buttonText}
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Toast 
        message={toastMessage} 
        isVisible={isToastVisible} 
        onClose={() => setIsToastVisible(false)} 
      />
    </>
  );
}
