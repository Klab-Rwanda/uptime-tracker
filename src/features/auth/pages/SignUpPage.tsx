import { useState, useEffect, useRef, type FormEvent, type ReactNode, type RefObject } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, CheckCircle2, Circle, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { authService } from '../services/authService';
import { getUserMessage } from '../../../services/apiClient';
import { AuthLayout } from '../components/AuthLayout';

const MIN_PASSWORD_LENGTH = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = 'details' | 'verify' | 'done';
type FieldErrors = Partial<Record<'email' | 'password' | 'confirmPassword' | 'verificationCode', string>>;

const inputClass = () => 'auth-input';

const Spinner = () => (
  <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const Field = ({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) => (
  <div>
    <label htmlFor={id} className="auth-label">
      {label}
    </label>
    {children}
    {error ? (
      <p id={`${id}-error`} className="auth-field-error" role="alert">
        {error}
      </p>
    ) : (
      hint
    )}
  </div>
);

const PasswordInput = ({
  id,
  value,
  onChange,
  hasError,
  autoComplete,
  inputRef,
  onBlur,
  maxLength,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  hasError: boolean;
  autoComplete: string;
  inputRef?: RefObject<HTMLInputElement>;
  onBlur?: () => void;
  maxLength?: number;
}) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-password-wrap">
      <input
        ref={inputRef}
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        onBlur={onBlur}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="••••••••••••"
        aria-invalid={hasError}
        aria-describedby={hasError ? `${id}-error` : undefined}
        className={inputClass()}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="auth-password-toggle"
      >
        {visible ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
      </button>
    </div>
  );
};

const Requirement = ({ met, children }: { met: boolean; children: ReactNode }) => (
  <li data-met={met}>
    {met ? <CheckCircle2 size={13} strokeWidth={2} /> : <Circle size={13} strokeWidth={1.5} />}
    {children}
  </li>
);

const Alert = ({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) => {
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div
      className={`auth-alert mb-6 ${tone === 'success' ? 'auth-success' : ''}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
};

export const SignUpPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register, verifyEmail, isLoading: authLoading, isAuthenticated, clearError } = useAuth();

  const signupEmail = (location.state as { email?: unknown } | null)?.email;

  const [step, setStep] = useState<Step>('details');
  const [email, setEmail] = useState(typeof signupEmail === 'string' ? signupEmail : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const verificationCodeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const passwordLongEnough = password.length >= MIN_PASSWORD_LENGTH;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const clearFieldError = (field: keyof FieldErrors) =>
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!email.trim()) errors.email = 'Email is required.';
    else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Password is required.';
    else if (!passwordLongEnough) errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
    else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    return errors;
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setNotice(null);

    const errors = validate();
    setFieldErrors(errors);
    if (errors.email) { emailRef.current?.focus(); return; }
    if (errors.password) { passwordRef.current?.focus(); return; }
    if (errors.confirmPassword) { confirmPasswordRef.current?.focus(); return; }

    setSubmitting(true);
    try {
      await register({ email: email.trim(), password, confirmPassword });
      setStep('verify');
      setVerificationCode('');
    } catch (err) {
      setFormError(getUserMessage(err, 'We could not create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setNotice(null);

    if (!/^\d{6}$/.test(verificationCode)) {
      setFieldErrors((prev) => ({ ...prev, verificationCode: 'Enter the 6-digit code from your email.' }));
      verificationCodeRef.current?.focus();
      return;
    }
    setFieldErrors((prev) => ({ ...prev, verificationCode: undefined }));

    setSubmitting(true);
    try {
      await verifyEmail(email.trim(), verificationCode);
      setStep('done');
    } catch (err) {
      setFormError(getUserMessage(err, 'We could not verify your email. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setFormError(null);
    setNotice(null);
    setResending(true);
    try {
      await authService.resendVerification(email.trim());
      setNotice('A new code is on its way. Check your inbox.');
    } catch (err) {
      setFormError(getUserMessage(err, 'We could not resend the code. Please try again.'));
    } finally {
      setResending(false);
    }
  };

  const backToDetails = () => {
    setStep('details');
    setFormError(null);
    setNotice(null);
  };

  return (
    <AuthLayout footer={step !== 'done' ? <>Already have an account? <Link className="auth-link" to="/login">Sign in</Link></> : undefined}>
          {step === 'details' && (
            <>
              <div className="mb-6">
                <h1>Create your account</h1>
                <p className="mt-2 text-sm">Start monitoring your platforms in minutes.</p>
              </div>

              {formError && <Alert tone="error">{formError}</Alert>}

              <form onSubmit={handleRegister} noValidate className="space-y-4">
                <Field id="email" label="Work email" error={fieldErrors.email}>
                  <input
                    ref={emailRef}
                    id="email"
                    name="email"
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    onBlur={() => setFieldErrors((prev) => ({ ...prev, email: !email.trim() ? 'Email is required.' : !EMAIL_PATTERN.test(email.trim()) ? 'Enter a valid email address.' : undefined }))}
                    placeholder="you@company.com"
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                    className={inputClass()}
                  />
                </Field>

                <Field
                  id="password"
                  label="Password"
                  error={fieldErrors.password}
                  hint={
                      <ul className="auth-checklist" aria-live="polite">
                      <Requirement met={passwordLongEnough}>
                        At least {MIN_PASSWORD_LENGTH} characters
                      </Requirement>
                    </ul>
                  }
                >
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    inputRef={passwordRef}
                    maxLength={128}
                    value={password}
                    onChange={(value) => {
                      setPassword(value);
                      clearFieldError('password');
                    }}
                    onBlur={() => setFieldErrors((prev) => ({ ...prev, password: !password ? 'Password is required.' : passwordLongEnough ? undefined : `Use at least ${MIN_PASSWORD_LENGTH} characters.` }))}
                    hasError={!!fieldErrors.password}
                  />
                </Field>

                <Field
                  id="confirm-password"
                  label="Confirm password"
                  error={fieldErrors.confirmPassword}
                  hint={
                    confirmPassword && (
                      <ul className="auth-checklist" aria-live="polite">
                        <Requirement met={passwordsMatch}>
                          {passwordsMatch ? 'Passwords match' : 'Passwords must match'}
                        </Requirement>
                      </ul>
                    )
                  }
                >
                  <PasswordInput
                    id="confirm-password"
                    autoComplete="new-password"
                    inputRef={confirmPasswordRef}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(value) => {
                      setConfirmPassword(value);
                      clearFieldError('confirmPassword');
                    }}
                    onBlur={() => setFieldErrors((prev) => ({ ...prev, confirmPassword: !confirmPassword ? 'Please confirm your password.' : password === confirmPassword ? undefined : 'Passwords do not match.' }))}
                    hasError={!!fieldErrors.confirmPassword}
                  />
                </Field>

                <button
                  type="submit"
                  disabled={submitting}
                  className="auth-primary-button mt-2"
                >
                  {submitting && <Spinner />}
                  {submitting ? 'Creating account…' : 'Create account'}
                </button>
              </form>
            </>
          )}

          {step === 'verify' && (
            <>
              <div className="mb-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <Mail size={18} strokeWidth={1.75} />
                </div>
                <h1>Check your email</h1>
                <p className="mt-2 text-sm">
                  We sent a 6-digit code to <span className="font-medium text-gray-800">{email.trim()}</span>.
                </p>
              </div>

              {formError && <Alert tone="error">{formError}</Alert>}
              {notice && <Alert tone="success">{notice}</Alert>}

              <form onSubmit={handleVerify} noValidate className="space-y-4">
                <Field id="verification-code" label="Verification code">
                  <input
                    ref={verificationCodeRef}
                    id="verification-code"
                    name="verification-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => { setVerificationCode(e.target.value.replace(/\D/g, '')); clearFieldError('verificationCode'); setFormError(null); }}
                    onBlur={() => setFieldErrors((prev) => ({ ...prev, verificationCode: /^\d{6}$/.test(verificationCode) ? undefined : 'Enter the 6-digit code from your email.' }))}
                    aria-invalid={!!fieldErrors.verificationCode}
                    aria-describedby={fieldErrors.verificationCode ? 'verification-code-error' : undefined}
                    placeholder="000000"
                    className={`${inputClass()} text-center font-mono text-lg tracking-[0.5em]`}
                  />
                  {fieldErrors.verificationCode && <p id="verification-code-error" className="auth-field-error" role="alert">{fieldErrors.verificationCode}</p>}
                </Field>

                <button
                  type="submit"
                  disabled={submitting || verificationCode.length !== 6}
                  className="auth-primary-button"
                >
                  {submitting && <Spinner />}
                  {submitting ? 'Verifying…' : 'Verify email'}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={backToDetails}
                  className="auth-link inline-flex items-center gap-1"
                >
                  <ArrowLeft size={14} strokeWidth={1.75} />
                  Change email
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="auth-link disabled:opacity-60"
                >
                  {resending ? 'Sending…' : 'Resend code'}
                </button>
              </div>
            </>
          )}

          {step === 'done' && (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600">
                <CheckCircle2 size={24} strokeWidth={1.75} />
              </div>
              <h1>You're all set</h1>
              <p className="mt-2 text-sm">Your email is verified. Sign in to get started.</p>
              <Link
                to="/login"
                className="auth-primary-button mt-6"
              >
                Continue to sign in
              </Link>
            </div>
          )}
    </AuthLayout>
  );
};

export default SignUpPage;
