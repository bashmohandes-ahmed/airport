import { useEffect, useState } from 'react';
import { AlertCircle, Plane, X } from 'lucide-react';

import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import LandingPage from './pages/LandingPage';
import Overview from './pages/Overview';
import ManagementPage from './pages/ManagementPage';
import SettingsPage from './pages/SettingsPage';
import { isSupabaseConfigured, supabase } from './lib/supabase';

export default function App() {
  const [active, setActive] = useState('Home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [loginLoading, setLoginLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const isPublicPage = active === 'Home';

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let mounted = true;

    const verifyAdminMembership = async (session) => {
      if (!session?.user?.id) {
        if (mounted) setIsAdmin(false);
        return;
      }

      const { data, error } = await supabase
        .from('airport_admins')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (mounted) setIsAdmin(!error && Boolean(data));
    };

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      const session = error ? null : data.session;
      setUser(session?.user || null);
      await verifyAdminMembership(session);
      if (mounted) setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      setIsAdmin(false);
      setAuthLoading(false);
      // Run the membership lookup after the auth callback completes.
      Promise.resolve().then(() => verifyAdminMembership(session));
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const navigate = (section) => {
    setActive(section);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLogin = () => {
    setAuthError('');
    setLoginOpen(true);
  };

  const page = isPublicPage
    ? <LandingPage user={user} onLogin={openLogin} onOpenPortal={() => navigate('Overview')} />
    : active === 'Overview'
      ? <Overview onNavigate={navigate} user={user} isAdmin={isAdmin} />
      : active === 'Settings'
        ? <SettingsPage user={user} />
        : <ManagementPage key={active} section={active} user={user} isAdmin={isAdmin} onNavigate={navigate} />;

  async function signIn(event) {
    event.preventDefault();
    setAuthError('');

    if (!isSupabaseConfigured) {
      setAuthError('Add your Supabase project URL and publishable key to .env.local, then restart the development server.');
      return;
    }

    setLoginLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoginLoading(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setLoginOpen(false);
      setPassword('');
      setActive('Overview');
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
    } else {
      setUser(null);
      setActive('Home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <div className={`app-shell ${isPublicPage ? 'public-mode' : 'management-mode'}`}>
      {!isPublicPage && (
        <>
          <div className={`sidebar-wrap ${mobileOpen ? 'open' : ''}`}>
            <Sidebar active={active} onNavigate={navigate} onClose={() => setMobileOpen(false)} />
          </div>
          {mobileOpen && (
            <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />
          )}
        </>
      )}

      <main className={isPublicPage ? 'public-main' : 'main-area'}>
        {!isPublicPage && (
          <>
            <Topbar
              title={active === 'Overview' ? 'Dashboard Overview' : active}
              onMenu={() => setMobileOpen(true)}
              user={user}
              isAdmin={isAdmin}
              onSignIn={openLogin}
              onSignOut={signOut}
            />

            {isSupabaseConfigured && (!user || (user && !isAdmin)) && !authLoading && (
              <div className="setup-banner">
                <span className="setup-banner-dot" />
                <strong>Administrator access required</strong>
                <span>{user ? 'Your account is not approved for airport administration.' : 'Sign in with an approved administrator account to manage live airport records.'} Preview information remains available.</span>
                <button onClick={openLogin}>Sign in</button>
              </div>
            )}

            {!isSupabaseConfigured && (
              <div className="setup-banner preview-banner">
                <span className="setup-banner-dot" />
                <strong>Preview environment</strong>
                <span>Connect Supabase in your .env.local file to enable authentication and live database operations.</span>
                <button onClick={() => navigate('Settings')}>Setup guide</button>
              </div>
            )}
          </>
        )}

        {page}

        {!isPublicPage && (
          <footer className="app-footer">
            <span>© {new Date().getFullYear()} Mansoura Airport Management System</span>
            <span><i /> {isSupabaseConfigured && user ? 'Database workspace connected' : 'Preview workspace'}</span>
          </footer>
        )}
      </main>

      {loginOpen && (
        <div className="modal-backdrop" onClick={() => setLoginOpen(false)}>
          <div className="login-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-x" onClick={() => setLoginOpen(false)} aria-label="Close sign in"><X size={18} /></button>
            <div className="login-logo"><Plane size={22} /></div>
            <p className="eyebrow">SECURE WORKSPACE</p>
            <h2>Administrator Sign In</h2>
            <p className="login-description">Access airport operations, management records and database tools.</p>
            <form onSubmit={signIn}>
              <label>Email Address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@example.com" autoComplete="username" /></label>
              <label>Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" /></label>
              {authError && <div className="auth-error"><AlertCircle size={15} />{authError}</div>}
              <button className="primary-button login-submit" type="submit" disabled={loginLoading}>{loginLoading ? 'Signing in...' : 'Sign In to Management Portal'}</button>
            </form>
            <button className="modal-close" onClick={() => setLoginOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
