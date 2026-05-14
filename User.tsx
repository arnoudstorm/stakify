import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebase';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { CreditCard, FileText, Settings, AlertCircle, CheckCircle2, X, Wallet } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

export default function Billing() {
  const [user, loading] = useAuthState(auth);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [billingDetails, setBillingDetails] = useState({ name: '', address: '', vatId: '' });
  const [paymentMethodType, setPaymentMethodType] = useState<'card' | 'paypal'>('card');
  const [paypalEmail, setPaypalEmail] = useState('');

  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);

  // Modals state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  // Form states
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      const fetchBillingData = async () => {
        try {
          const subQ = query(collection(db, 'subscriptions'), where('userId', '==', user.uid));
          const subSnap = await getDocs(subQ);
          setSubscriptions(subSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          
          const invQ = query(collection(db, 'invoices'), where('userId', '==', user.uid));
          const invSnap = await getDocs(invQ);
          setInvoices(invSnap.docs.map(d => ({ id: d.id, ...d.data() })));

          // Fetch billing details
          const billingRef = doc(db, 'billing', user.uid);
          const billingSnap = await getDoc(billingRef);
          if (billingSnap.exists()) {
            setBillingDetails(billingSnap.data() as any);
          }

          // Fetch payment methods
          const pmQ = query(collection(db, 'payment_methods'), where('userId', '==', user.uid));
          const pmSnap = await getDocs(pmQ);
          setPaymentMethods(pmSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        } catch (e) {
          console.error("Failed to fetch billing data", e);
        } finally {
          setIsLoading(false);
        }
      };
      fetchBillingData();
    }
  }, [user]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'billing', user.uid), billingDetails, { merge: true });
      setShowDetailsModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    try {
      let newMethod;
      if (paymentMethodType === 'card') {
        newMethod = {
          userId: user.uid,
          last4: cardNumber.slice(-4) || '4242',
          brand: 'Visa',
          expMonth: expiry.split('/')[0] || '12',
          expYear: expiry.split('/')[1] || '24',
          isDefault: paymentMethods.length === 0,
          createdAt: new Date(),
          type: 'card'
        };
      } else {
        newMethod = {
          userId: user.uid,
          brand: 'PayPal',
          paypalEmail: paypalEmail || user.email || 'user@paypal.com',
          isDefault: paymentMethods.length === 0,
          createdAt: new Date(),
          type: 'paypal'
        };
      }
      await setDoc(doc(collection(db, 'payment_methods')), newMethod);
      setPaymentMethods([...paymentMethods, newMethod]);
      setShowPaymentModal(false);
      setCardNumber('');
      setExpiry('');
      setCvc('');
      setPaypalEmail('');
      setPaymentMethodType('card');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="pt-24 pb-16 px-6 md:px-12 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white mb-2">Billing & Subscriptions</h1>
          <p className="text-text-muted text-sm">Manage your hosting plans and payment methods.</p>
        </div>
        <Link to="/pricing" className="bg-primary/10 text-primary border border-primary/20 px-5 py-2.5 rounded-lg font-semibold text-[14px] hover:bg-primary/20 transition-colors">
          Upgrade Plan
        </Link>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          {/* Active Subscriptions */}
          <div className="bg-surface border border-border-main rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6 border-b border-border-light pb-4">
              <CreditCard className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold text-white">Your Subscriptions</h2>
            </div>
            
            {isLoading ? (
              <div className="text-text-muted text-sm">Loading subscriptions...</div>
            ) : subscriptions.length > 0 ? (
              <div className="space-y-4">
                {subscriptions.map(sub => (
                  <div key={sub.id} className="border border-border-light rounded-lg p-4 bg-surface-active flex justify-between items-center flex-wrap gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-white text-lg">{sub.planId.replace('-', ' ').toUpperCase()}</h3>
                        <span className="bg-emerald-500/10 text-emerald-500 text-xs px-2 py-0.5 rounded-full border border-emerald-500/20 font-semibold">{sub.status}</span>
                      </div>
                      <p className="text-sm text-text-muted">Next billing date: {sub.nextBillingDate?.toDate ? sub.nextBillingDate.toDate().toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button className="text-sm px-3 py-1.5 border border-border-light hover:bg-white/[0.05] rounded-md transition-colors text-white font-medium">Auto-renew Settings</button>
                      <button className="text-sm px-3 py-1.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 rounded-md transition-colors font-medium">Cancel</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-text-muted py-4">You have no active subscriptions.</div>
            )}
          </div>

          {/* Payment History */}
          <div className="bg-surface border border-border-main rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6 border-b border-border-light pb-4">
              <FileText className="w-5 h-5 text-purple-500" />
              <h2 className="text-xl font-bold text-white">Payment History & Invoices</h2>
            </div>
            
            {invoices.length > 0 ? (
              <div className="divide-y divide-border-light">
                {invoices.map(inv => (
                  <div key={inv.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-white mb-1">${inv.amount} {inv.currency}</div>
                      <div className="text-xs text-text-faint">{inv.createdAt?.toDate ? inv.createdAt.toDate().toLocaleDateString() : 'Recent'} &middot; {inv.planId}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> Paid</span>
                      <button className="text-xs text-primary hover:underline">Download PDF</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-text-muted py-4">No payment history found.</div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-surface border border-border-main rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Payment Methods</h3>
            {paymentMethods.length > 0 ? (
              <div className="space-y-3 mb-4">
                {paymentMethods.map((pm, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border border-border-light bg-surface-active rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="bg-white/10 p-1.5 rounded">
                        {pm.type === 'paypal' ? <Wallet className="w-4 h-4 text-white" /> : <CreditCard className="w-4 h-4 text-white" />}
                      </div>
                      <div>
                        {pm.type === 'paypal' ? (
                          <>
                            <p className="text-white text-sm font-medium">PayPal</p>
                            <p className="text-text-muted text-xs">{pm.paypalEmail}</p>
                          </>
                        ) : (
                          <>
                            <p className="text-white text-sm font-medium">{pm.brand} ending in {pm.last4}</p>
                            <p className="text-text-muted text-xs">Expires {pm.expMonth}/{pm.expYear}</p>
                          </>
                        )}
                      </div>
                    </div>
                    {pm.isDefault && (
                      <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded font-bold">DEFAULT</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-muted mb-4">You have no saved payment methods.</p>
            )}
            
            <button onClick={() => setShowPaymentModal(true)} className="text-sm bg-surface-active border border-border-light px-4 py-2 rounded-lg text-white font-medium hover:bg-white/[0.05] transition-colors w-full">
              Add Payment Method
            </button>
          </div>
          
          <div className="bg-surface border border-border-main rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Billing Details</h3>
            {billingDetails.name ? (
              <div className="text-sm text-text-muted mb-4 space-y-1">
                 <p className="text-white font-medium">{billingDetails.name}</p>
                 <p>{billingDetails.address}</p>
                 {billingDetails.vatId && <p>VAT: {billingDetails.vatId}</p>}
              </div>
            ) : (
              <p className="text-sm text-text-muted mb-4">Add your VAT or Company ID for exact invoice generation.</p>
            )}
            <button onClick={() => setShowDetailsModal(true)} className="text-sm bg-surface-active border border-border-light px-4 py-2 rounded-lg text-white font-medium hover:bg-white/[0.05] transition-colors w-full flex justify-center items-center gap-2">
              <Settings className="w-4 h-4"/> Manage Details
            </button>
          </div>
        </div>
      </div>

      {/* Payment Method Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowPaymentModal(false)} />
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-surface border border-border-main rounded-xl p-6 w-full max-w-md relative z-10 shadow-2xl">
                <button onClick={() => setShowPaymentModal(false)} className="absolute top-4 right-4 text-text-muted hover:text-white"><X className="w-5 h-5"/></button>
                <h2 className="text-xl font-bold text-white mb-6">Add Payment Method</h2>
                <div className="flex gap-4 mb-6">
                  <button type="button" onClick={() => setPaymentMethodType('card')} className={`flex-1 py-2 rounded-lg font-bold border transition-all ${paymentMethodType === 'card' ? 'bg-primary/20 border-primary text-primary' : 'bg-surface-active border-border-light text-text-muted hover:text-white'}`}>Credit Card</button>
                  <button type="button" onClick={() => setPaymentMethodType('paypal')} className={`flex-1 py-2 rounded-lg font-bold border transition-all ${paymentMethodType === 'paypal' ? 'bg-primary/20 border-primary text-primary' : 'bg-surface-active border-border-light text-text-muted hover:text-white'}`}>PayPal</button>
                </div>
                {paymentMethodType === 'card' ? (
                  <form onSubmit={handleAddPaymentMethod} className="space-y-4">
                       <div>
                         <label className="block text-sm font-medium text-text-muted mb-2">Card Number</label>
                         <div className="relative">
                           <CreditCard className="absolute left-3 top-3.5 w-4 h-4 text-text-muted" />
                           <input required type="text" value={cardNumber} onChange={e => setCardNumber(e.target.value)} placeholder="0000 0000 0000 0000" className="w-full bg-surface-active border border-border-main rounded-lg pl-10 pr-4 py-3 text-white outline-none focus:border-primary" />
                         </div>
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                         <div>
                           <label className="block text-sm font-medium text-text-muted mb-2">Expiry Date</label>
                           <input required type="text" value={expiry} onChange={e => setExpiry(e.target.value)} placeholder="MM/YY" className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary" />
                         </div>
                         <div>
                           <label className="block text-sm font-medium text-text-muted mb-2">CVC</label>
                           <input required type="text" value={cvc} onChange={e => setCvc(e.target.value)} placeholder="123" className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary" />
                         </div>
                       </div>
                       <div className="pt-4 flex gap-3">
                         <button type="button" onClick={() => setShowPaymentModal(false)} className="flex-1 btn btn-secondary">Cancel</button>
                         <button type="submit" disabled={isSaving} className="flex-1 btn btn-primary">{isSaving ? 'Saving...' : 'Add Card'}</button>
                       </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                     <p className="text-sm text-text-muted mb-4">Connect your PayPal account to use it as a payment method or to receive funds.</p>
                     <PayPalScriptProvider options={{ "clientId": import.meta.env.VITE_PAYPAL_CLIENT_ID || "test", currency: "USD" }}>
                       <PayPalButtons
                         style={{ layout: "vertical", color: "blue", shape: "rect", label: "paypal" }}
                         createOrder={(data, actions) => {
                           return actions.order.create({
                             intent: "CAPTURE",
                             purchase_units: [
                               {
                                 description: "Account Verification",
                                 amount: {
                                   currency_code: "USD",
                                   value: "1.00",
                                 },
                               },
                             ],
                           });
                         }}
                         onApprove={async (data, actions) => {
                           if (!actions.order) return;
                           try {
                             const details = await actions.order.capture();
                             const newMethod = {
                               userId: user?.uid,
                               brand: 'PayPal',
                               paypalEmail: details.payer?.email_address || 'user@paypal.com',
                               isDefault: paymentMethods.length === 0,
                               createdAt: new Date(),
                               type: 'paypal'
                             };
                             await setDoc(doc(collection(db, 'payment_methods')), newMethod);
                             setPaymentMethods(prev => [...prev, newMethod]);
                             setShowPaymentModal(false);
                           } catch (error) {
                             console.error("PayPal Error", error);
                           }
                         }}
                         onError={(err) => {
                           console.error("PayPal Error:", err);
                         }}
                       />
                     </PayPalScriptProvider>
                     <button type="button" onClick={() => setShowPaymentModal(false)} className="w-full btn btn-secondary">Cancel</button>
                  </div>
                )}
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Billing Details Modal */}
      <AnimatePresence>
        {showDetailsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDetailsModal(false)} />
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-surface border border-border-main rounded-xl p-6 w-full max-w-md relative z-10 shadow-2xl">
                <button onClick={() => setShowDetailsModal(false)} className="absolute top-4 right-4 text-text-muted hover:text-white"><X className="w-5 h-5"/></button>
                <h2 className="text-xl font-bold text-white mb-6">Billing Details</h2>
                <form onSubmit={handleSaveDetails} className="space-y-4">
                   <div>
                     <label className="block text-sm font-medium text-text-muted mb-2">Company Name or Full Name</label>
                     <input type="text" value={billingDetails.name} onChange={e => setBillingDetails({...billingDetails, name: e.target.value})} placeholder="Acme Corp" className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary" />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-text-muted mb-2">Billing Address</label>
                     <textarea value={billingDetails.address} onChange={e => setBillingDetails({...billingDetails, address: e.target.value})} placeholder="123 Main St, City, Country" className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary h-24 resize-none" />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-text-muted mb-2">VAT or Tax ID (Optional)</label>
                     <input type="text" value={billingDetails.vatId} onChange={e => setBillingDetails({...billingDetails, vatId: e.target.value})} placeholder="GB123456789" className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary" />
                   </div>
                   <div className="pt-4 flex gap-3">
                     <button type="button" onClick={() => setShowDetailsModal(false)} className="flex-1 btn btn-secondary">Cancel</button>
                     <button type="submit" disabled={isSaving} className="flex-1 btn btn-primary">{isSaving ? 'Saving...' : 'Save Details'}</button>
                   </div>
                </form>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
