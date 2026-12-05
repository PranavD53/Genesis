import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useDialog } from '../../hooks/useDialog';
import { useAuth } from '../../context/AuthContext';
import { transitions } from '../../design-system/tokens';
import { X, Mail, Lock, User, Phone, Globe, CheckCircle2, AlertCircle, ShieldCheck, KeyRound } from 'lucide-react';
import { TextField } from '../ui/TextField';
import { PrimaryButton } from '../ui/PrimaryButton';
import { PasswordChecklist, checkPassword } from './PasswordChecklist';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_RE = /^[a-zA-Z\s.'-]{2,50}$/;

/** "← Back" on the left, "Resend" (or its countdown) on the right. */
const BackAndResend: React.FC<{
  onBack: () => void;
  backLabel: string;
  canResend: boolean;
  countdown: number;
  onResend: () => void;
  resendLabel: string;
  disabled: boolean;
}> = ({ onBack, backLabel, canResend, countdown, onResend, resendLabel, disabled }) => (
  <div className="flex items-center justify-between text-xs pt-2 text-muted">
    <button type="button" onClick={onBack} className="underline hover:text-ink transition-colors py-2">
      {backLabel}
    </button>
    {canResend ? (
      <button
        type="button"
        onClick={onResend}
        disabled={disabled}
        className="text-brand font-bold hover:underline py-2"
      >
        {resendLabel}
      </button>
    ) : (
      <span aria-live="off">Resend in {countdown}s</span>
    )}
  </div>
);

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authMode,
    closeAuthModal,
    openAuthModal,
    sendEmailOtp,
    verifyEmailOtp,
    signUpWithPassword,
    signInWithPassword,
    requestPasswordReset,
    resetPassword
  } = useAuth();

  // Password reset: null = normal sign-in/register, 'email' = ask for email, 'code' = code + new password
  const [resetStep, setResetStep] = useState<null | 'email' | 'code'>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Email code step (after register, and after password sign-in on an untrusted device)
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState<'register' | 'signin'>('signin');
  const [trustDevice, setTrustDevice] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isNameValid = fullName.trim().length >= 2 && NAME_RE.test(fullName.trim());
  const isEmailValid = EMAIL_RE.test(email.trim());
  const isPasswordStrong = checkPassword(password).isStrong;
  const isPasswordMatching = password.length > 0 && password === confirmPassword;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if ((isOtpSent || resetStep === 'code') && countdown > 0) {
      timer = setTimeout(() => setCountdown(prev => prev - 1), 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [isOtpSent, resetStep, countdown]);

  useEffect(() => {
    if (isAuthModalOpen) {
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsOtpSent(false);
      setOtpCode('');
      setCountdown(60);
      setCanResend(false);
      setResetStep(null);
    }
  }, [isAuthModalOpen, authMode]);

  const dialogRef = useDialog<HTMLDivElement>(isAuthModalOpen, closeAuthModal);

  if (!isAuthModalOpen) return null;

  const clearMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const enterCodeStep = (purpose: 'register' | 'signin', message: string) => {
    setOtpPurpose(purpose);
    setIsOtpSent(true);
    setCountdown(60);
    setCanResend(false);
    setSuccessMessage(message);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!isNameValid) return setErrorMessage('Please enter a valid full name (letters only, minimum 2 characters).');
    if (!isEmailValid) return setErrorMessage('Please enter a valid email address (e.g. founder@domain.com).');
    if (!isPasswordStrong) return setErrorMessage('Password must meet all strength criteria before continuing.');
    if (!isPasswordMatching) return setErrorMessage('Passwords do not match. Please verify both password fields.');

    setLoading(true);
    const { error, requiresOtp } = await signUpWithPassword(email.trim(), password, fullName.trim(), phone.trim(), country.trim());
    setLoading(false);
    if (error) return setErrorMessage(error);
    if (requiresOtp) {
      enterCodeStep('register', `A 6-digit confirmation code has been sent to ${email.trim()}. Enter it below to activate your account.`);
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!isEmailValid) return setErrorMessage('Please enter a valid email address.');
    if (!password || password.length < 6) return setErrorMessage('Please enter your account password.');

    setLoading(true);
    // On a trusted device this signs straight in and closes the dialog.
    const { error, requiresOtp } = await signInWithPassword(email.trim(), password);
    setLoading(false);
    if (error) return setErrorMessage(error);
    if (requiresOtp) {
      enterCodeStep('signin', `Password verified. A 6-digit code has been sent to ${email.trim()}.`);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (otpCode.trim().length < 6) return setErrorMessage('Please enter the 6-digit code from your email.');
    setLoading(true);
    const { error } = await verifyEmailOtp(email.trim(), otpCode.trim(), otpPurpose === 'register' ? 'signup' : 'email', trustDevice);
    setLoading(false);
    if (error) setErrorMessage(error);
  };

  const resetFields = () => {
    clearMessages();
    setPassword('');
    setConfirmPassword('');
    setOtpCode('');
  };

  const handleRequestReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    clearMessages();
    if (!isEmailValid) return setErrorMessage('Please enter a valid email address.');
    setLoading(true);
    const { error } = await requestPasswordReset(email.trim());
    setLoading(false);
    if (error) return setErrorMessage(error);
    setResetStep('code');
    setCountdown(60);
    setCanResend(false);
    setIsOtpSent(false);
    setSuccessMessage(`If an account exists for ${email.trim()}, a 6-digit reset code is on its way.`);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (otpCode.trim().length < 6) return setErrorMessage('Please enter the 6-digit code from your email.');
    if (!isPasswordStrong) return setErrorMessage('Password must meet all strength criteria before continuing.');
    if (!isPasswordMatching) return setErrorMessage('Passwords do not match.');
    setLoading(true);
    const { error } = await resetPassword(email.trim(), otpCode.trim(), password);
    setLoading(false);
    if (error) setErrorMessage(error);
  };

  const handleResendOtp = async () => {
    setErrorMessage(null);
    setLoading(true);
    const { error } = await sendEmailOtp(email.trim(), fullName.trim() || 'Founder');
    setLoading(false);
    if (error) return setErrorMessage(error);
    setCountdown(60);
    setCanResend(false);
    setSuccessMessage(`A fresh 6-digit code was sent to ${email.trim()}.`);
  };

  const codeField = (label: string) => (
    <TextField
      label={label}
      icon={KeyRound}
      variant="code"
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      required
      value={otpCode}
      onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
      placeholder="000000"
    />
  );

  const eyebrow = resetStep
    ? 'Password reset'
    : isOtpSent
    ? 'Email confirmation'
    : authMode === 'register'
    ? 'New founder registration'
    : 'Founder sign in';
  const title = resetStep
    ? 'Reset your password'
    : isOtpSent
    ? 'Check your email'
    : authMode === 'register'
    ? 'Create encrypted account'
    : 'Sign in with password';
  const subtitle =
    resetStep === 'email'
      ? "Enter your account email and we'll send a 6-digit reset code."
      : resetStep === 'code'
      ? `Enter the code sent to ${email} and choose a new password.`
      : isOtpSent
      ? `Enter the 6-digit code sent to ${email}.`
      : authMode === 'register'
      ? 'New founders confirm their email with a 6-digit code. Personal fields are AES-256-GCM encrypted.'
      : 'Sign in with your email and password, then confirm with a code sent to your email.';

  const tabClass = (active: boolean) =>
    `min-h-[44px] py-2.5 text-sm font-medium rounded-lg transition-all ${
      active
        ? 'bg-brand text-on-brand font-bold shadow-sm'
        : 'text-muted hover:text-ink'
    }`;

  return (
    <motion.div
      {...transitions.overlay}
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center sm:p-4 bg-canvas/85 backdrop-blur-md"
      onMouseDown={e => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <motion.div
        {...transitions.rise}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        aria-describedby="auth-modal-subtitle"
        tabIndex={-1}
        className="relative w-full sm:max-w-md h-full sm:h-auto sm:max-h-[92vh] overflow-y-auto overscroll-contain sm:rounded-3xl bg-surface sm:border border-ink/15 shadow-2xl p-6 pt-[max(1.5rem,env(safe-area-inset-top))] sm:p-8 text-left space-y-5"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-3 sm:p-2 rounded-full text-muted hover:text-ink hover:bg-ink/5 transition-colors"
          aria-label="Close sign-in dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pr-10">
          <span className="text-xs text-brand font-bold">{eyebrow}</span>
          <h2 id="auth-modal-title" className="font-display text-2xl font-medium tracking-tight text-ink">
            {title}
          </h2>
          <p id="auth-modal-subtitle" className="text-sm text-muted leading-relaxed">
            {subtitle}
          </p>
        </div>

        {!isOtpSent && !resetStep && (
          <div role="tablist" aria-label="Account" className="grid grid-cols-2 p-1 rounded-xl bg-ink/5 border border-ink/10">
            <button type="button" role="tab" aria-selected={authMode === 'signin'} onClick={() => openAuthModal('signin')} className={tabClass(authMode === 'signin')}>
              Sign In
            </button>
            <button type="button" role="tab" aria-selected={authMode === 'register'} onClick={() => openAuthModal('register')} className={tabClass(authMode === 'register')}>
              Register
            </button>
          </div>
        )}

        {errorMessage && (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-negative/10 border border-negative/20 text-sm text-negative leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-positive/10 border border-positive/20 text-sm text-positive leading-relaxed">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        {resetStep === 'email' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <TextField
              label="Account Email Address"
              icon={Mail}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="founder@domain.com"
            />
            <PrimaryButton loading={loading} disabled={!isEmailValid}>
              Send reset code
            </PrimaryButton>
            <div className="text-xs pt-1 text-muted">
              <button
                type="button"
                onClick={() => {
                  resetFields();
                  setResetStep(null);
                }}
                className="underline hover:text-ink transition-colors py-2"
              >
                ← Back to sign in
              </button>
            </div>
          </form>
        ) : resetStep === 'code' ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {codeField('6-Digit Reset Code')}
            <div>
              <TextField
                label="New Password"
                icon={Lock}
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <PasswordChecklist password={password} />
            </div>
            <TextField
              label="Confirm New Password"
              icon={Lock}
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              invalid={confirmPassword.length > 0 && !isPasswordMatching}
              error="Passwords don't match."
            />
            <PrimaryButton loading={loading} disabled={otpCode.length < 6 || !isPasswordStrong || !isPasswordMatching}>
              Set new password & sign in
            </PrimaryButton>
            <BackAndResend
              onBack={() => {
                resetFields();
                setResetStep(null);
              }}
              backLabel="← Back to sign in"
              canResend={canResend}
              countdown={countdown}
              onResend={() => handleRequestReset()}
              resendLabel="Resend code"
              disabled={loading}
            />
          </form>
        ) : isOtpSent ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {codeField('6-Digit Email Code')}
            <label className="flex items-start gap-3 p-3 rounded-xl bg-ink/5 border border-ink/10 cursor-pointer text-sm text-body">
              <input
                type="checkbox"
                checked={trustDevice}
                onChange={e => setTrustDevice(e.target.checked)}
                className="mt-0.5 w-5 h-5 shrink-0 accent-brand"
              />
              <span>
                Trust this device for 30 days
                <span className="block text-xs text-muted mt-0.5">
                  You'll still need your password, but won't be asked for an email code here. Don't tick this on a shared computer.
                </span>
              </span>
            </label>
            <PrimaryButton loading={loading} disabled={otpCode.length < 6}>
              {otpPurpose === 'register' ? 'Confirm & create account' : 'Confirm & sign in'}
            </PrimaryButton>
            <BackAndResend
              onBack={() => {
                setIsOtpSent(false);
                setOtpCode('');
                clearMessages();
              }}
              backLabel="← Back"
              canResend={canResend}
              countdown={countdown}
              onResend={handleResendOtp}
              resendLabel="Resend code"
              disabled={loading}
            />
          </form>
        ) : authMode === 'register' ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
            <TextField
              label="Full Name *"
              icon={User}
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Alex Rivera"
              invalid={fullName.length > 0 && !isNameValid}
              error="Letters only, at least 2 characters."
            />
            <TextField
              label="Email Address *"
              icon={Mail}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="founder@domain.com"
              invalid={email.length > 0 && !isEmailValid}
              error="Enter an email like founder@domain.com."
            />
            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
              <TextField
                label="Phone (Encrypted)"
                icon={Phone}
                compact
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+91 98..."
              />
              <TextField
                label="Country (Encrypted)"
                icon={Globe}
                compact
                type="text"
                autoComplete="country-name"
                value={country}
                onChange={e => setCountry(e.target.value)}
                placeholder="India / US"
              />
            </div>
            <div>
              <TextField
                label="Password *"
                icon={Lock}
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <PasswordChecklist password={password} />
            </div>
            <TextField
              label="Confirm Password *"
              icon={Lock}
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              invalid={confirmPassword.length > 0 && !isPasswordMatching}
              error="Passwords don't match."
            />
            <PrimaryButton loading={loading} disabled={!isNameValid || !isEmailValid || !isPasswordStrong || !isPasswordMatching}>
              Send verification code
            </PrimaryButton>
          </form>
        ) : (
          <form onSubmit={handlePasswordSignIn} className="space-y-4">
            <TextField
              label="Registered Email Address"
              icon={Mail}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="founder@domain.com"
            />
            <TextField
              label="Password"
              icon={Lock}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <div className="text-right -mt-1">
              <button
                type="button"
                onClick={() => {
                  resetFields();
                  setResetStep('email');
                }}
                className="text-xs text-brand hover:underline py-2"
              >
                Forgot password?
              </button>
            </div>
            <PrimaryButton loading={loading} disabled={!isEmailValid || password.length < 6}>
              Sign in
            </PrimaryButton>
            <p className="text-xs text-muted text-center">
              We'll email you a 6-digit code unless you've trusted this device.
            </p>
          </form>
        )}

        <div className="pt-3 border-t border-ink/10 flex items-center justify-between text-xs text-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-positive" aria-hidden="true" />
            <span>AES-256-GCM encrypted · email-verified</span>
          </div>
          <span className="text-xs text-faint">Genesis Auth</span>
        </div>
      </motion.div>
    </motion.div>
  );
};
