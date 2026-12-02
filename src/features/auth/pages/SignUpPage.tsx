import { useState, useEffect, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Eye, EyeOff, AlertCircle, CheckCircle2, Circle, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { authService } from '../services/authService';
import { getUserMessage } from '../../../services/apiClient';

const MIN_PASSWORD_LENGTH = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = 'details' | 'verify' | 'done';
type FieldErrors = Partial<Record<'fullName' | 'email' | 'password' | 'confirmPassword', string>>;

const inputClass = (hasError: boolean) =>
  `block w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:ring-2 ${
    hasError
      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
      : 'border-gray-300 focus:border-indigo-500 focus:ring-indigo-100'
  }`;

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
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-800">
      {label}
    </label>
    {children}
    {error ? (
      <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600">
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
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  hasError: boolean;
  autoComplete: string;
}) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="••••••••••••"
        aria-invalid={hasError}
        aria-describedby={hasError ? `${id}-error` : undefined}
        className={`${inputClass(hasError)} pr-10`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-gray-400 transition-colors hover:text-gray-600"
      >
        {visible ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
      </button>
    </div>
  );
};

const Requirement = ({ met, children }: { met: boolean; children: ReactNode }) => (
  <li className={`flex items-center gap-1.5 text-xs ${met ? 'text-green-700' : 'text-gray-500'}`}>
    {met ? <CheckCircle2 size={13} strokeWidth={2} /> : <Circle size={13} strokeWidth={1.5} />}
    {children}
  </li>
);

const Alert = ({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) => {
  const styles =
    tone === 'error'
      ? 'border-red-100 bg-red-50 text-red-700'
      : 'border-green-200 bg-green-50 text-green-800';
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div
      className={`mb-6 flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${styles}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
};

export const SignUpPage = () => {
  const navigate = useNavigate();
  const { register, verifyEmail, isLoading: authLoading, isAuthenticated, clearError } = useAuth();

  const [step, setStep] = useState<Step>('details');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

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
    if (!fullName.trim()) errors.fullName = 'Full name is required.';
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
    setFormError(null);
    setNotice(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, confirmPassword });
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
    setFormError(null);
    setNotice(null);

    if (!/^\d{6}$/.test(verificationCode)) {
      setFormError('Enter the 6-digit code from your email.');
      return;
    }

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
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded text-blue-800">
            <Activity size={20} strokeWidth={2} />
          </div>
          <span className="text-lg font-bold tracking-tight text-gray-900">PulseMonitor</span>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          {step === 'details' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
                <p className="mt-1.5 text-sm text-gray-500">Start monitoring your platforms in minutes.</p>
              </div>

              {formError && <Alert tone="error">{formError}</Alert>}

              <form onSubmit={handleRegister} noValidate className="space-y-4">
                <Field id="full-name" label="Full name" error={fieldErrors.fullName}>
                  <input
                    id="full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    placeholder="Jane Doe"
                    aria-invalid={!!fieldErrors.fullName}
                    aria-describedby={fieldErrors.fullName ? 'full-name-error' : undefined}
                    className={inputClass(!!fieldErrors.fullName)}
                  />
                </Field>

                <Field id="email" label="Work email" error={fieldErrors.email}>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    placeholder="you@company.com"
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                    className={inputClass(!!fieldErrors.email)}
                  />
                </Field>

                <Field
                  id="password"
                  label="Password"
                  error={fieldErrors.password}
                  hint={
                    <ul className="mt-2 space-y-1">
                      <Requirement met={passwordLongEnough}>
                        At least {MIN_PASSWORD_LENGTH} characters
                      </Requirement>
                    </ul>
                  }
                >
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(value) => {
                      setPassword(value);
                      clearFieldError('password');
                    }}
                    hasError={!!fieldErrors.password}
                  />
                </Field>

                <Field
                  id="confirm-password"
                  label="Confirm password"
                  error={fieldErrors.confirmPassword}
                  hint={
                    confirmPassword && (
                      <ul className="mt-2">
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
                    value={confirmPassword}
                    onChange={(value) => {
                      setConfirmPassword(value);
                      clearFieldError('confirmPassword');
                    }}
                    hasError={!!fieldErrors.confirmPassword}
                  />
                </Field>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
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
                <h1 className="text-2xl font-bold text-gray-900">Check your email</h1>
                <p className="mt-1.5 text-sm text-gray-500">
                  We sent a 6-digit code to <span className="font-medium text-gray-800">{email.trim()}</span>.
                </p>
              </div>

              {formError && <Alert tone="error">{formError}</Alert>}
              {notice && <Alert tone="success">{notice}</Alert>}

              <form onSubmit={handleVerify} noValidate className="space-y-4">
                <Field id="verification-code" label="Verification code">
                  <input
                    id="verification-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className={`${inputClass(false)} text-center font-mono text-lg tracking-[0.5em]`}
                  />
                </Field>

                <button
                  type="submit"
                  disabled={submitting || verificationCode.length !== 6}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Spinner />}
                  {submitting ? 'Verifying…' : 'Verify email'}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={backToDetails}
                  className="inline-flex items-center gap-1 text-gray-500 transition-colors hover:text-gray-800"
                >
                  <ArrowLeft size={14} strokeWidth={1.75} />
                  Change email
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="font-medium text-indigo-600 transition-colors hover:text-indigo-500 disabled:opacity-60"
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
              <h1 className="text-2xl font-bold text-gray-900">You're all set</h1>
              <p className="mt-1.5 text-sm text-gray-500">Your email is verified. Sign in to get started.</p>
              <Link
                to="/login"
                className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
              >
                Continue to sign in
              </Link>
            </div>
          )}
        </div>

        {step !== 'done' && (
          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-800 transition-colors hover:text-blue-700">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default SignUpPage;
