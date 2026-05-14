import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Github, KeyRound, Mail, ArrowRight, ShieldCheck, Link as LinkIcon, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { useSignInWithGoogle, useSignInWithEmailAndPassword, useCreateUserWithEmailAndPassword } from 'react-firebase-hooks/auth';
import { signInWithCustomToken, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';

type AuthMode = 'initial' | 'password-login' | 'password-signup' | 'code-send' | 'code-verify' | 'magic-link';

export default function Login() {
  const [signInWithGoogle, gUser, gLoading, gError] = useSignInWithGoogle(auth);
  const [signInWithEmail, eUser, eLoading, eError] = useSignInWithEmailAndPassword(auth);
  const [createUserWithEmail, cUser, cLoading, cError] = useCreateUserWithEmailAndPassword(auth);
  
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('initial');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  useEffect(() => {
    // Handle Magic Link Sign In
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let savedEmail = window.localStorage.getItem('emailForSignIn');
      if (!savedEmail) {
        savedEmail = window.prompt('Please provide your email for confirmation');
      }
      if (savedEmail) {
        setIsLoading(true);
        signInWithEmailLink(auth, savedEmail, window.location.href)
          .then(() => {
            window.localStorage.removeItem('emailForSignIn');
            navigate('/console');
          })
          .catch((err) => {
            setMessage({ type: 'error', text: err.message });
            setIsLoading(false);
          });
      }
    }
  }, [navigate]);

  useEffect(() => {
    if (gUser || eUser || cUser || auth.currentUser) {
      navigate('/console');
    }
  }, [gUser, eUser, cUser, auth.currentUser, navigate]);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      setMode('code-verify');
      setMessage({ type: 'success', text: 'Verification code sent to ' + email });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      if (data.customToken) {
         await signInWithCustomToken(auth, data.customToken);
         navigate('/console');
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await signInWithEmail(email, password);
  };

  const handlePasswordSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    await createUserWithEmail(email, password);
  };

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    try {
      // Using Firebase Native Magic Link
      const actionCodeSettings = {
        url: window.location.origin + '/console', // Redirect back to console
        handleCodeInApp: true,
      };
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', email);
      setMessage({ type: 'success', text: 'Magic link sent to ' + email + '!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const renderInitial = () => (
    <div className="space-y-4">
      <button onClick={() => setMode('code-send')} className="w-full h-12 bg-primary hover:bg-primary/90 text-white rounded-lg font-semibold flex items-center justify-center gap-3 transition-colors mb-4">
        <KeyRound className="w-5 h-5" />
        Continue with Email Code
      </button>

      <div className="flex gap-4">
        <button onClick={() => setMode('password-login')} className="w-1/2 h-12 bg-surface-active hover:bg-[#333] border border-border-light text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
           <Mail className="w-4 h-4" /> Password
        </button>
        <button onClick={() => setMode('magic-link')} className="w-1/2 h-12 bg-surface-active hover:bg-[#333] border border-border-light text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
           <LinkIcon className="w-4 h-4" /> Magic Link
        </button>
      </div>

      <div className="relative py-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border-main"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-surface text-text-muted">Or continue with</span>
        </div>
      </div>

      <button onClick={() => signInWithGoogle()} disabled={gLoading} className="w-full h-12 bg-white hover:bg-gray-100 text-black rounded-lg font-semibold flex items-center justify-center gap-3 transition-colors mb-4 disabled:opacity-50">
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          <path d="M1 1h22v22H1z" fill="none" />
        </svg>
        {gLoading ? 'Processing...' : 'Google'}
      </button>

      <button className="w-full h-12 bg-[#222] hover:bg-[#333] border border-border-light text-white rounded-lg font-semibold flex items-center justify-center gap-3 transition-colors cursor-not-allowed opacity-50" title="Coming soon">
        <Github className="w-5 h-5" /> GitHub
      </button>

      <div className="mt-8 pt-6 border-t border-border-main flex justify-center gap-6">
        <a href="https://x.com/ArtimonOff" target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors" title="Twitter/X">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 22.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <a href="https://discord.gg/t2vn5eaAUx" target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors" title="Discord">
           <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
             <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
           </svg>
        </a>
        <a href="https://www.instagram.com/stackifyhosting?igsh=MXF5aXljZzg4eWlhYg==" target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-white transition-colors" title="Instagram">
           <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
             <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd" />
           </svg>
        </a>
      </div>
    </div>
  );

  return (
    <div className="pt-32 pb-16 px-6 md:px-12 max-w-md mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-surface border border-border-main p-8 rounded-xl shadow-2xl">
        <div className="mb-8">
          <Link to="/" className="inline-block text-text-muted hover:text-white mb-6 text-sm flex items-center gap-2">
            ← Back to Home
          </Link>
          <div className="w-12 h-12 bg-primary/20 rounded-xl mb-4 flex items-center justify-center"><ShieldCheck className="text-primary w-6 h-6"/></div>
          <h1 className="font-display text-2xl font-extrabold text-white mb-2">
            {mode === 'initial' && 'Welcome to Stackify'}
            {(mode === 'password-login' || mode === 'password-signup') && 'Authentication'}
            {mode === 'code-send' && 'Secure Login'}
            {mode === 'code-verify' && 'Verify Code'}
            {mode === 'magic-link' && 'Magic Link Login'}
          </h1>
          <p className="text-text-muted text-sm">
            {mode === 'initial' && 'Sign in to your account securely.'}
            {mode === 'code-send' && 'We will send a fast, secure onetime code to your email.'}
            {mode === 'code-verify' && 'Enter the 6-digit code sent to your email.'}
            {mode === 'password-login' && 'Log in with your existing password.'}
            {mode === 'password-signup' && 'Create a new account with a password.'}
            {mode === 'magic-link' && 'Get a 1-click secure login link sent directly to your inbox.'}
          </p>
        </div>

        {message && (
          <div className={`p-4 rounded-lg mb-6 text-sm flex items-start gap-3 ${message.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
             <span>{message.text}</span>
          </div>
        )}

        {(eError || cError) && (
          <div className="p-4 rounded-lg mb-6 text-sm bg-red-500/10 text-red-500 border border-red-500/20">
             {eError?.message || cError?.message}
          </div>
        )}

        <AnimatePresence mode="wait">
          {mode === 'initial' && (
            <motion.div key="initial" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>{renderInitial()}</motion.div>
          )}

          {mode === 'code-send' && (
            <motion.form key="code-send" initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} onSubmit={handleSendCode} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-muted mb-2">Email Address</label>
                <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="hello@example.com" />
              </div>
              <button disabled={isLoading} type="submit" className="w-full btn btn-primary flex justify-center gap-2">
                {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Send Code'} <ArrowRight className="w-5 h-5" />
              </button>
              <button type="button" onClick={() => setMode('initial')} className="w-full py-3 text-sm text-text-muted hover:text-white transition-colors">Go Back</button>
            </motion.form>
          )}

          {mode === 'code-verify' && (
            <motion.form key="code-verify" initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} onSubmit={handleVerifyCode} className="space-y-4">
               <div>
                <label className="block text-sm font-medium text-text-muted mb-2">Verification Code</label>
                <input required type="text" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-4 text-center text-3xl tracking-[0.5em] font-mono text-white outline-none focus:border-primary transition-colors" placeholder="000000" />
              </div>
              <button disabled={isLoading || code.length !== 6} type="submit" className="w-full btn btn-primary flex justify-center gap-2">
                {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Verify & Login'}
              </button>
              <button type="button" onClick={() => setMode('code-send')} className="w-full py-3 text-sm text-text-muted hover:text-white transition-colors">Different Email?</button>
            </motion.form>
          )}

          {(mode === 'password-login' || mode === 'password-signup') && (
             <motion.form key="password-auth" initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} onSubmit={mode === 'password-login' ? handlePasswordLogin : handlePasswordSignup} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-muted mb-2">Email Address</label>
                  <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="name@company.com" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-text-muted">Password</label>
                  </div>
                  <input required type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="••••••••" />
                </div>
                <button disabled={eLoading || cLoading} type="submit" className="w-full btn btn-primary flex justify-center gap-2">
                  {eLoading || cLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : (mode === 'password-login' ? 'Sign In' : 'Create Account')}
                </button>
                <div className="flex justify-between mt-4">
                  <button type="button" onClick={() => setMode(mode === 'password-login' ? 'password-signup' : 'password-login')} className="text-sm text-primary hover:text-white transition-colors">
                     {mode === 'password-login' ? "Don't have an account?" : 'Already have an account?'}
                  </button>
                  <button type="button" onClick={() => setMode('initial')} className="text-sm text-text-muted hover:text-white transition-colors">Go Back</button>
                </div>
             </motion.form>
          )}

          {mode === 'magic-link' && (
             <motion.form key="magic-link" initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} onSubmit={handleSendMagicLink} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-muted mb-2">Email Address</label>
                  <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-surface-active border border-border-main rounded-lg px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="hello@example.com" />
                </div>
                <button disabled={isLoading} type="submit" className="w-full btn border border-border-light bg-[#111] hover:bg-[#222] text-white flex justify-center gap-2">
                  {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Send Magic Link'} <LinkIcon className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setMode('initial')} className="w-full py-3 text-sm text-text-muted hover:text-white transition-colors">Go Back</button>
             </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
