import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, CreditCard, Wallet, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { addDoc, collection, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

const OFFSETS = {
  'USA': { 'Starter': 0.50, 'Standard': 1.00, 'Premium': 2.00, 'Shared Hosting': 0.50, 'Business Hosting': 1.00, 'High Performance': 2.00, 'Basic VPS': 1.00, 'Pro VPS': 2.00, 'Enterprise Limitless': 5.00 },
  'Singapore': { 'Starter': 2.00, 'Standard': 3.00, 'Premium': 5.00, 'Shared Hosting': 2.00, 'Business Hosting': 3.00, 'High Performance': 5.00, 'Basic VPS': 3.00, 'Pro VPS': 5.00, 'Enterprise Limitless': 10.00 },
  'Tokyo': { 'Starter': 3.00, 'Standard': 5.00, 'Premium': 7.00, 'Shared Hosting': 3.00, 'Business Hosting': 5.00, 'High Performance': 7.00, 'Basic VPS': 5.00, 'Pro VPS': 8.00, 'Enterprise Limitless': 15.00 }
};

export default function Checkout() {
  const { planId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [user, loading] = useAuthState(auth);
  
  const cycle = searchParams.get('cycle') || 'monthly';
  const region = searchParams.get('region') || 'USA';
  
  const [pricingConfig, setPricingConfig] = useState<any>({
     "Discord Bot Hosting": { "starter": 2.99, "standard": 5.99, "premium": 11.99 },
     "Website Hosting": { "shared-hosting": 2.49, "business-hosting": 5.99, "high-performance": 11.99 },
     "VPS Hosting (Root)": { "basic-vps": 4.99, "pro-vps": 9.99, "enterprise-limitless": 19.99 }
  });
  const [priceLoaded, setPriceLoaded] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate('/login?redirect=/pricing');
  }, [user, loading, navigate]);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const docRef = doc(db, 'system', 'pricing');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
           const data = docSnap.data();
           // Normalize keys to kebab case for lookup
           const normalized = {
             "Discord Bot Hosting": {
               "starter": data["Discord Bot Hosting"]?.["Starter"] || 2.99,
               "standard": data["Discord Bot Hosting"]?.["Standard"] || 5.99,
               "premium": data["Discord Bot Hosting"]?.["Premium"] || 11.99,
             },
             "Website Hosting": {
               "shared-hosting": data["Website Hosting"]?.["Shared Hosting"] || 2.49,
               "business-hosting": data["Website Hosting"]?.["Business Hosting"] || 5.99,
               "high-performance": data["Website Hosting"]?.["High Performance"] || 11.99,
             },
             "VPS Hosting (Root)": {
               "basic-vps": data["VPS Hosting (Root)"]?.["Basic VPS"] || 4.99,
               "pro-vps": data["VPS Hosting (Root)"]?.["Pro VPS"] || 9.99,
               "enterprise-limitless": data["VPS Hosting (Root)"]?.["Enterprise Limitless"] || 19.99,
             }
           };
           setPricingConfig(normalized);
        }
      } catch (e) {
        console.error("Failed to fetch prices", e);
      } finally {
        setPriceLoaded(true);
      }
    };
    fetchPrices();
  }, []);

  const getPlanDetails = () => {
    if (!planId) return null;
    let category = "";
    let tierKey = "";
    let tierName = "";
    if (planId.startsWith("discord-")) {
      category = "Discord Bot Hosting";
      tierKey = planId.replace("discord-", "");
      tierName = tierKey.charAt(0).toUpperCase() + tierKey.slice(1);
    } else if (planId.startsWith("web-")) {
      category = "Website Hosting";
      tierKey = planId.replace("web-", "");
      tierName = tierKey.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    } else if (planId.startsWith("vps-")) {
      category = "VPS Hosting (Root)";
      tierKey = planId.replace("vps-", "");
      tierName = tierKey.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    } else {
      return null;
    }
    const basePrice = pricingConfig[category]?.[tierKey] || 0;
    
    // Add offset
    let offset = 0;
    if (region !== 'Germany/Finland') {
      const offsetsForRegion = OFFSETS[region as keyof typeof OFFSETS];
      if (offsetsForRegion) {
        const offsetMatch = Object.keys(offsetsForRegion).find(k => k.toLowerCase().replace(' ', '-') === tierKey);
        if (offsetMatch) {
          offset = offsetsForRegion[offsetMatch as keyof typeof offsetsForRegion] || 0;
        }
      }
    }
    const monthlyPrice = basePrice + offset;
    return { name: `${category} - ${tierName}`, monthlyPrice };
  };

  const plan = getPlanDetails();
  
  if (!priceLoaded) return null; // Wait for initial render 

  if (!plan) return <div className="pt-32 text-center text-white">Plan not found</div>;

  const price = cycle === 'yearly' ? (plan.monthlyPrice * 10).toFixed(2) : plan.monthlyPrice.toFixed(2);

  const handlePayment = async () => {
    setIsProcessing(true);
    setError('');
    
    try {
      // Create checkout session using our API (which integrates Stripe)
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          planId, 
          paymentMethod,
          cycle,
          userId: user?.uid 
        })
      });
      
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Payment failed');
      
      // Simulate real checkout if it's the demo URL
      if (data.dummyUrl || data.url.includes("demo")) {
        setTimeout(async () => {
          // Add subscription to firestore after successful mock payment
          const subRef = await addDoc(collection(db, 'subscriptions'), {
            userId: user!.uid,
            planId,
            status: 'Active',
            method: paymentMethod,
            createdAt: serverTimestamp(),
            nextBillingDate: new Date(Date.now() + (cycle === 'monthly' ? 30 : 365) * 24 * 60 * 60 * 1000)
          });
          
          await addDoc(collection(db, 'invoices'), {
            userId: user!.uid,
            amount: parseFloat(price as string),
            currency: 'USD',
            status: 'Paid',
            planId,
            createdAt: serverTimestamp()
          });

          setSuccess(true);
          const projectId = searchParams.get('projectId');
          setTimeout(() => navigate(projectId ? `/project/${projectId}` : '/console'), 3000);
        }, 2000);
      } else {
        window.location.href = data.url; // Redirect to actual Stripe checkout
      }

    } catch (e: any) {
      setError(e.message || 'An error occurred during payment.');
    } finally {
      if(!success) setIsProcessing(false); // only stop processing if not successful
    }
  };

  if (success) {
    return (
      <div className="pt-32 pb-24 px-6 md:px-12 max-w-lg mx-auto flex flex-col items-center text-center">
        <motion.div
           initial={{ scale: 0 }}
           animate={{ scale: 1 }}
           className="w-20 h-20 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mb-6"
        >
          <CheckCircle2 className="w-10 h-10" />
        </motion.div>
        <h1 className="text-3xl font-bold text-white mb-4">Payment Successful!</h1>
        <p className="text-text-muted mb-8">
          Your hosting plan has been activated. A receipt has been sent to your email.
        </p>
        <div className="text-sm text-text-faint">Redirecting to dashboard...</div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-24 px-6 md:px-12 max-w-5xl mx-auto grid md:grid-cols-2 gap-12">
      <div>
        <h1 className="text-3xl font-extrabold text-white mb-2">Complete your purchase</h1>
        <p className="text-text-muted mb-8">Secure, encrypted payment processing.</p>

        <div className="space-y-4 mb-8">
          <h3 className="text-sm font-semibold text-text-faint uppercase tracking-wider mb-2">Select Payment Method</h3>
          
          {[
            { id: 'gcash', name: 'GCash (via PayMongo)', icon: Wallet },
            { id: 'paypal', name: 'PayPal', icon: CreditCard }
          ].map((method) => (
            <div 
              key={method.id}
              onClick={() => setPaymentMethod(method.id)}
              className={`p-4 rounded-xl border flex items-center gap-4 cursor-pointer transition-colors ${
                paymentMethod === method.id 
                  ? 'bg-primary/10 border-primary text-white' 
                  : 'bg-surface-active border-border-light text-text-muted hover:border-border-main'
              }`}
            >
              <method.icon className={`w-5 h-5 ${paymentMethod === method.id ? 'text-primary' : ''}`} />
              <span className="font-semibold">{method.name}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

      </div>

      <div>
        <div className="bg-surface border border-border-main rounded-2xl p-6 sticky top-24 shadow-2xl shadow-black/40">
          <h3 className="text-xl font-bold text-white mb-6 border-b border-border-light pb-4">Order Summary</h3>
          
          <div className="flex justify-between items-center mb-4">
            <div>
              <div className="text-white font-semibold">{plan.name}</div>
              <div className="text-sm text-text-muted capitalize">{cycle} billing</div>
            </div>
            <div className="text-white font-bold">${price}</div>
          </div>
          
          <div className="border-t border-border-light my-4 pt-4 flex justify-between items-center">
            <div className="text-text-muted">Subtotal</div>
            <div className="text-white">${price}</div>
          </div>
          
          <div className="flex justify-between items-center mb-6">
            <div className="text-text-muted">Tax (Calculated at checkout)</div>
            <div className="text-white">$0.00</div>
          </div>

          <div className="border-t border-border-light my-6 pt-6 flex justify-between items-center text-lg font-bold">
            <div className="text-white">Total Due Today</div>
            <div className="text-white">${price}</div>
          </div>

          {paymentMethod === 'paypal' ? (
             <div className="mt-6">
               <PayPalScriptProvider options={{ "clientId": import.meta.env.VITE_PAYPAL_CLIENT_ID || "test", currency: "USD" }}>
                 <PayPalButtons
                   style={{ layout: "vertical", color: "blue", shape: "rect", label: "pay" }}
                   createOrder={(data, actions) => {
                     return actions.order.create({
                       intent: "CAPTURE",
                       purchase_units: [
                         {
                           description: `${plan.name} (${cycle} billing)`,
                           amount: {
                             currency_code: "USD",
                             value: price.toString(),
                           },
                         },
                       ],
                     });
                   }}
                   onApprove={async (data, actions) => {
                     if (!actions.order) return;
                     try {
                       setIsProcessing(true);
                       await actions.order.capture();
                       
                       // Create subscription record
                       await addDoc(collection(db, 'subscriptions'), {
                         userId: user?.uid || 'guest',
                         planId,
                         cycle,
                         status: 'active',
                         startDate: serverTimestamp(),
                         paymentMethod: 'paypal'
                       });
                       
                       setSuccess(true);
                       const projectId = searchParams.get('projectId');
                       setTimeout(() => navigate(projectId ? `/project/${projectId}` : '/console'), 3000);
                     } catch (error) {
                       setError("PayPal payment failed. Please try again.");
                     } finally {
                       setIsProcessing(false);
                     }
                   }}
                   onError={(err) => {
                     setError("PayPal encountered an error. Choose an alternative payment method.");
                   }}
                 />
               </PayPalScriptProvider>
             </div>
          ) : (
            <button 
              disabled={isProcessing}
              onClick={handlePayment}
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-primary/25 shadow-inner flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" />
                  Pay ${price} Securely
                </>
              )}
            </button>
          )}
          
          <div className="mt-4 text-center text-xs text-text-faint flex items-center justify-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Payments are secure and encrypted.
          </div>
        </div>
      </div>
    </div>
  );
}
