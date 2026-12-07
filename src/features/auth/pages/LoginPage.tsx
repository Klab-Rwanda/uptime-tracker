import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, LoaderCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { ApiError, getUserMessage } from '../../../services/apiClient';
import { AuthLayout } from '../components/AuthLayout';
import { superAdminApi } from '../../../services/superAdminApi';

const emailMessage = (value: string) => {
  if (!value.trim()) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email address.';
  return '';
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading, isAuthenticated, clearError } = useAuth();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get('expired') === '1';
  const from = (location.state as { from?: { pathname?: unknown; search?: unknown; hash?: unknown } } | null)?.from;
  const fromPath = typeof from?.pathname === 'string' ? from.pathname : '';
  const isSafeInternalPath = fromPath.startsWith('/') && !fromPath.startsWith('//') && !fromPath.includes('\\');
  const safeSearch = typeof from?.search === 'string' && from.search.startsWith('?') ? from.search : '';
  const safeHash = typeof from?.hash === 'string' && from.hash.startsWith('#') ? from.hash : '';
  const redirectTo = isSafeInternalPath && fromPath !== '/login' ? `${fromPath}${safeSearch}${safeHash}` : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => clearError(), [clearError]);
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    let current = true;
    const destination = async () => {
      if (isSafeInternalPath && fromPath !== '/login' && fromPath !== '/dashboard') return redirectTo;
      try {
        await superAdminApi.stats();
        return '/admin';
      } catch {
        return redirectTo;
      }
    };
    void destination().then((path) => { if (current) navigate(path, { replace: true }); });
    return () => { current = false; };
  }, [isLoading, isAuthenticated, isSafeInternalPath, fromPath, navigate, redirectTo]);

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    const emailError = emailMessage(email);
    if (emailError) errors.email = emailError;
    if (!password) errors.password = 'Enter your password.';
    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (errors.email) { emailRef.current?.focus(); return; }
    if (errors.password) { passwordRef.current?.focus(); return; }

    try {
      await login({ email: email.trim(), password });
    } catch (error) {
      const genericCredentialError = error instanceof ApiError && error.status === 401 && error.code !== 'email_not_verified';
      setSubmitError(genericCredentialError ? 'Email or password is incorrect' : getUserMessage(error, 'We could not sign you in. Check your connection and try again.'));
    }
  };

  return (
    <AuthLayout footer={<span>New to PulseMonitor? <Link className="auth-link" to="/signup">Create an account</Link></span>}>
      <div className="mb-6">
        <h1>Welcome back</h1>
        <p className="mt-2 text-sm">Sign in to continue to your workspace.</p>
      </div>

      {sessionExpired && <div className="auth-alert auth-notice mb-5" role="status"><LockKeyhole size={17} /><p>Your session expired. Sign in again to continue.</p></div>}
      {submitError && <div className="auth-alert mb-5" role="alert"><AlertCircle size={17} className="mt-0.5 shrink-0" /><p>{submitError}</p></div>}

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="grid gap-5">
        <div>
          <label className="auth-label" htmlFor="login-email">Email</label>
          <input
            ref={emailRef}
            id="login-email"
            name="email"
            type="email"
            maxLength={255}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => { setEmail(event.target.value); setSubmitError(null); setFieldErrors((prev) => ({ ...prev, email: undefined })); }}
            onBlur={() => setFieldErrors((prev) => ({ ...prev, email: emailMessage(email) || undefined }))}
            placeholder="you@company.com"
            aria-invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            className="auth-input"
          />
          {fieldErrors.email && <p id="login-email-error" className="auth-field-error" role="alert">{fieldErrors.email}</p>}
        </div>

        <div>
          <div className="mb-[7px] flex items-center justify-between gap-3">
            <label className="auth-label mb-0" htmlFor="login-password">Password</label>
            <Link className="auth-link text-[13px]" to="/forgot-password">Forgot password?</Link>
          </div>
          <div className="auth-password-wrap">
            <input
              ref={passwordRef}
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              maxLength={128}
              autoComplete="current-password"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setSubmitError(null); setFieldErrors((prev) => ({ ...prev, password: undefined })); }}
              onBlur={() => setFieldErrors((prev) => ({ ...prev, password: password ? undefined : 'Enter your password.' }))}
              placeholder="Enter your password"
              aria-invalid={!!fieldErrors.password}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              className="auth-input"
            />
            <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {fieldErrors.password && <p id="login-password-error" className="auth-field-error" role="alert">{fieldErrors.password}</p>}
        </div>

        <button className="auth-primary-button mt-1" type="submit" disabled={isLoading}>
          {isLoading ? <><LoaderCircle size={17} className="animate-spin" />Checking your account…</> : <>Sign in <ArrowRight size={17} /></>}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
