import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import { auth } from '../firebase';
import { Logo } from './Logo';

export default function Layout() {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen selection:bg-primary selection:text-white flex flex-col">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border-faint">
        <div className="max-w-7xl mx-auto px-12 h-[72px] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <Logo className="w-8 h-8" />
            <span className="font-display font-bold text-2xl tracking-tight text-white">STACK<span className="text-primary">IFY</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-[14px] font-medium">
            <Link to="/#features" className="text-text-muted hover:text-text-secondary transition-colors">Features</Link>
            <Link to="/pricing" className="text-text-muted hover:text-text-secondary transition-colors">Pricing</Link>
            <Link to="/docs" className="text-text-muted hover:text-text-secondary transition-colors">Documentation</Link>
          </div>
          <div className="flex items-center gap-4">
            {!loading && user ? (
              <>
                <Link to="/admin" className="text-sm font-semibold text-orange-400 hover:text-orange-300 mr-2 shrink-0">Admin</Link>
                <div className="text-sm text-text-muted mr-4 hidden md:flex items-center gap-4">
                  <span>{user.email}</span>
                  <Link to="/profile/settings" className="text-text-muted hover:text-white transition-colors">Profile</Link>
                  <Link to="/security" className="text-text-muted hover:text-white transition-colors">Security</Link>
                </div>
                <button onClick={handleSignOut} className="hidden md:flex font-semibold text-[14px] text-text-muted hover:text-text-secondary transition-colors px-2">Sign Out</button>
                <Link to="/console" className="bg-primary text-white px-6 py-2 rounded-lg font-semibold text-[14px] hover:bg-primary/90 transition-colors flex items-center justify-center">
                  Console
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden md:flex font-semibold text-[14px] text-text-muted hover:text-text-secondary transition-colors px-5">Log in</Link>
                <Link to="/login" className="bg-primary text-white px-6 py-2 rounded-lg font-semibold text-[14px] hover:bg-primary/90 transition-colors flex items-center justify-center">
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 mt-[72px]">
        <Outlet />
      </main>

      {/* Footer / Region Status Banner */}
      <footer className="h-16 bg-[#0a0a0a] border-t border-[#222222] flex items-center justify-center gap-12 text-[12px] text-text-faint uppercase tracking-[1px] shrink-0 mt-auto">
        <span>Network Status: Online</span>
        <div className="hidden md:flex items-center gap-12 text-text-muted font-semibold">
          <div className="flex items-center"><span className="w-2 h-2 bg-[#10b981] rounded-full mr-2"></span>US East (N. Virginia)</div>
          <div className="flex items-center"><span className="w-2 h-2 bg-[#10b981] rounded-full mr-2"></span>EU West (Frankfurt)</div>
          <div className="flex items-center"><span className="w-2 h-2 bg-[#10b981] rounded-full mr-2"></span>Asia Pacific (Tokyo)</div>
        </div>
        <span>Latency: 14ms Avg</span>
      </footer>
    </div>
  );
}
