import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { useAdminAuth } from '../auth/AdminAuthContext';

export function AdminLoginPage() {
  const { login, loading, session, isTestMode } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const from = typeof location.state?.from?.pathname === 'string' ? location.state.from.pathname : '/admin';
  const destination = from.startsWith('/admin') ? from : '/admin';

  useEffect(() => {
    if (!loading && session) navigate(destination, { replace: true });
  }, [loading, session, navigate, destination]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!email.trim()) { setError('Email is required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Please enter a valid email address.'); return; }
    if (!password) { setError('Password is required.'); return; }
    try {
      await login({ email: email.trim(), password });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not sign you in. Please try again.');
    }
  };

  return <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 pb-20 bg-gray-50">
    <div className="w-full max-w-[384px]">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 rounded flex items-center justify-center text-blue-800"><Activity size={20} strokeWidth={2} /></div>
        <span className="font-bold text-gray-900 text-lg tracking-tight">PulseMonitor</span>
      </div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Admin login</h1>
        <p className="text-sm text-gray-500">Sign in to the PulseMonitor administration dashboard.</p>
      </div>
      {isTestMode && <div className="mb-5 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">Test mode · Not connected to backend</div>}
      {searchParams.get('expired') === '1' && <div className="mb-5 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">Your session has expired. Please sign in again.</div>}
      {error && <div className="mb-6 flex items-start gap-2 px-3 py-2 rounded bg-red-50 border border-red-100" role="alert"><AlertCircle size={14} strokeWidth={1.5} className="text-red-600 shrink-0 mt-0.5"/><p className="text-sm text-red-700">{error}</p></div>}
      <form onSubmit={(event) => void submit(event)} className="space-y-5">
        <div><label htmlFor="admin-email" className="block text-sm font-medium text-gray-800 mb-2">Email</label><input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-md text-sm leading-5 bg-white text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"/></div>
        <div><label htmlFor="admin-password" className="block text-sm font-medium text-gray-800 mb-2">Password</label><div className="relative"><input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="•••••••" className="block w-full pl-3 pr-12 py-2 border border-gray-300 rounded-md text-sm leading-5 bg-white text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"/><button type="button" aria-label="Toggle password visibility" className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={16} strokeWidth={1.5}/> : <Eye size={16} strokeWidth={1.5}/>}</button></div></div>
        <button type="submit" disabled={loading} className="w-full inline-flex items-center gap-2 justify-center py-2.5 px-4 border border-transparent shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-md">{loading ? <><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-r-transparent"/>Signing in…</> : <><Lock size={16} strokeWidth={1.5}/><span className="ml-2">Sign in to admin</span></>}</button>
      </form>
    </div>
  </div>;
}
