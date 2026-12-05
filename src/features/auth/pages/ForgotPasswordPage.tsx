import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Circle, Eye, EyeOff, KeyRound, LoaderCircle } from 'lucide-react';
import { authService } from '../services/authService';
import { ApiError, getUserMessage } from '../../../services/apiClient';
import { AuthLayout } from '../components/AuthLayout';

const MIN_PASSWORD_LENGTH = 12;
const COOLDOWN_SECONDS = 60;
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [complete, setComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const requestResetCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError(null);
    if (!email.trim() || !validEmail(email)) {
      setFieldErrors({ email: !email.trim() ? 'Enter your email address.' : 'Enter a valid email address.' });
      emailRef.current?.focus();
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await authService.requestPasswordReset(email.trim());
      setCodeSent(true);
      setCooldown(COOLDOWN_SECONDS);
    } catch (cause) {
      setError(getUserMessage(cause, 'We could not request a reset code. Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError(null);
    const errors: Record<string, string> = {};
    if (!/^\d{6}$/.test(code)) errors.code = 'Enter the 6-digit code from your email.';
    if (!newPassword) errors.password = 'Enter a new password.';
    else if (newPassword.length < MIN_PASSWORD_LENGTH) errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    if (!confirmPassword) errors.confirm = 'Confirm your new password.';
    else if (newPassword !== confirmPassword) errors.confirm = 'Passwords do not match.';
    setFieldErrors(errors);
    if (errors.code) { codeRef.current?.focus(); return; }
    if (errors.password) { passwordRef.current?.focus(); return; }
    if (errors.confirm) { confirmRef.current?.focus(); return; }

    setLoading(true);
    try {
      await authService.resetPassword(email.trim(), code, newPassword);
      setComplete(true);
      setFieldErrors({});
    } catch (cause) {
      const invalidCode = cause instanceof ApiError && (cause.code === 'invalid_code' || cause.code === 'invalid_token');
      setError(invalidCode ? 'That code is invalid or has expired. Request a new code and try again.' : getUserMessage(cause, 'We could not reset your password. Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    if (cooldown > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      await authService.requestPasswordReset(email.trim());
      setCooldown(COOLDOWN_SECONDS);
    } catch (cause) {
      setError(getUserMessage(cause, 'We could not resend a reset code. Try again shortly.'));
    } finally {
      setLoading(false);
    }
  };

  const passwordRequirementMet = newPassword.length >= MIN_PASSWORD_LENGTH;
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <AuthLayout footer={<span>Remember your password? <Link className="auth-link" to="/login">Back to sign in</Link></span>}>
      {complete ? (
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8FCF5] text-[#008856]"><CheckCircle2 size={25} /></span>
          <h1>Password updated</h1>
          <p className="mt-2 text-sm">Your password has been reset. You can now sign in with your new password.</p>
          <Link to="/login" className="auth-primary-button mt-6">Continue to sign in</Link>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2FF] text-[#1D63FF]"><KeyRound size={19} /></span>
            <h1>{codeSent ? 'Check your email' : 'Forgot password?'}</h1>
            <p className="mt-2 text-sm">{codeSent ? 'Enter the code from your email and choose a new password.' : 'Enter the email address on your account. We’ll send a reset code if an account matches.'}</p>
          </div>

          {error && <div className="auth-alert mb-5" role="alert"><AlertCircle size={17} className="mt-0.5 shrink-0" /><p>{error}</p></div>}
          {!codeSent ? (
            <form onSubmit={(event) => void requestResetCode(event)} noValidate className="grid gap-5">
              <div>
                <label htmlFor="reset-email" className="auth-label">Email</label>
                <input ref={emailRef} id="reset-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required value={email} onChange={(event) => { setEmail(event.target.value); setFieldErrors({}); setError(null); }} onBlur={() => setFieldErrors((prev) => ({ ...prev, email: !email.trim() ? 'Enter your email address.' : !validEmail(email) ? 'Enter a valid email address.' : '' }))} className="auth-input" aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? 'reset-email-error' : undefined} placeholder="you@company.com" />
                {fieldErrors.email && <p id="reset-email-error" className="auth-field-error" role="alert">{fieldErrors.email}</p>}
              </div>
              <button type="submit" className="auth-primary-button" disabled={loading}>{loading ? <><LoaderCircle size={17} className="animate-spin" />Sending…</> : <>Send reset code <ArrowRight size={17} /></>}</button>
            </form>
          ) : (
            <>
              <div className="mb-5 rounded-xl border border-[#B7EAD6] bg-[#E8FCF5] px-3.5 py-3 text-sm text-[#008856] dark:border-[#285344] dark:bg-[#18352D] dark:text-[#2BE194]" role="status">
                If an account exists for this email, a reset code has been sent to <strong>{email}</strong>.
              </div>
              <form onSubmit={(event) => void resetPassword(event)} noValidate className="grid gap-4">
                <div>
                  <label htmlFor="reset-code" className="auth-label">6-digit reset code</label>
                  <input ref={codeRef} id="reset-code" name="one-time-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, '')); setFieldErrors((prev) => ({ ...prev, code: '' })); }} onBlur={() => setFieldErrors((prev) => ({ ...prev, code: /^\d{6}$/.test(code) ? '' : 'Enter the 6-digit code from your email.' }))} className="auth-input font-mono tracking-[.2em]" placeholder="000000" aria-invalid={!!fieldErrors.code} aria-describedby={fieldErrors.code ? 'reset-code-error' : undefined} />
                  {fieldErrors.code && <p id="reset-code-error" className="auth-field-error" role="alert">{fieldErrors.code}</p>}
                </div>
                <div>
                  <label htmlFor="new-password" className="auth-label">New password</label>
                  <div className="auth-password-wrap"><input ref={passwordRef} id="new-password" name="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} maxLength={128} value={newPassword} onChange={(event) => { setNewPassword(event.target.value); setFieldErrors((prev) => ({ ...prev, password: '' })); }} onBlur={() => setFieldErrors((prev) => ({ ...prev, password: !newPassword ? 'Enter a new password.' : passwordRequirementMet ? '' : `Use at least ${MIN_PASSWORD_LENGTH} characters.` }))} className="auth-input" aria-invalid={!!fieldErrors.password} aria-describedby="password-rules" />
                    <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </div>
                  {fieldErrors.password && <p className="auth-field-error" role="alert">{fieldErrors.password}</p>}
                  <ul id="password-rules" className="auth-checklist" aria-live="polite"><li data-met={passwordRequirementMet}>{passwordRequirementMet ? <CheckCircle2 size={14} /> : <Circle size={14} />}At least {MIN_PASSWORD_LENGTH} characters</li></ul>
                </div>
                <div>
                  <label htmlFor="confirm-password" className="auth-label">Confirm new password</label>
                  <div className="auth-password-wrap"><input ref={confirmRef} id="confirm-password" name="confirm-password" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setFieldErrors((prev) => ({ ...prev, confirm: '' })); }} onBlur={() => setFieldErrors((prev) => ({ ...prev, confirm: !confirmPassword ? 'Confirm your new password.' : passwordsMatch ? '' : 'Passwords do not match.' }))} className="auth-input" aria-invalid={!!fieldErrors.confirm} aria-describedby={fieldErrors.confirm ? 'confirm-password-error' : undefined} />
                    <button type="button" className="auth-password-toggle" onClick={() => setShowConfirmPassword((shown) => !shown)} aria-label={showConfirmPassword ? 'Hide password' : 'Show password'} aria-pressed={showConfirmPassword}>{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </div>
                  {fieldErrors.confirm && <p id="confirm-password-error" className="auth-field-error" role="alert">{fieldErrors.confirm}</p>}
                  {confirmPassword && !fieldErrors.confirm && <ul className="auth-checklist" aria-live="polite"><li data-met={passwordsMatch}>{passwordsMatch ? <CheckCircle2 size={14} /> : <KeyRound size={14} />}Passwords match</li></ul>}
                </div>
                <button type="submit" className="auth-primary-button mt-1" disabled={loading}>{loading ? <><LoaderCircle size={17} className="animate-spin" />Updating…</> : <>Update password <ArrowRight size={17} /></>}</button>
              </form>
              <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                <button type="button" className="auth-link" onClick={() => { setCodeSent(false); setCode(''); setNewPassword(''); setConfirmPassword(''); setError(null); setFieldErrors({}); }}>Change email</button>
                <button type="button" onClick={() => void resendCode()} disabled={loading || cooldown > 0} className="auth-link disabled:cursor-not-allowed disabled:opacity-50">{loading ? 'Sending…' : cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend reset code'}</button>
              </div>
            </>
          )}
        </>
      )}
    </AuthLayout>
  );
};
