import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Globe,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Check,
  KeyRound
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authMode,
    closeAuthModal,
    openAuthModal,
    sendEmailOtp,
    verifyEmailOtp,
    signUpWithPassword,
    signInWithPassword
  } = useAuth();

  // Registration & Sign-In Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // OTP Verification State (Mandatory after both Register and Email+Password Sign-In)
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState<'register' | 'signin'>('signin');
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Validation Flags
  const isNameValid = fullName.trim().length >= 2 && /^[a-zA-Z\s.'-]{2,50}$/.test(fullName.trim());
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
  const isPasswordStrong = hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial;
  const isPasswordMatching = password.length > 0 && password === confirmPassword;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isOtpSent && countdown > 0) {
      timer = setTimeout(() => setCountdown(prev => prev - 1), 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [isOtpSent, countdown]);

  useEffect(() => {
    if (isAuthModalOpen) {
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsOtpSent(false);
      setOtpCode('');
      setCountdown(60);
      setCanResend(false);
    }
  }, [isAuthModalOpen, authMode]);

  if (!isAuthModalOpen) return null;

  // Step 1 (Register): Validate new founder -> verify non-duplicate -> dispatch Brevo OTP
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isNameValid) {
      setErrorMessage('Please enter a valid full name (letters only, minimum 2 characters).');
      return;
    }
    if (!isEmailValid) {
      setErrorMessage('Please enter a valid email address (e.g. founder@domain.com).');
      return;
    }
    if (!isPasswordStrong) {
      setErrorMessage('Password must meet all strength criteria before continuing.');
      return;
    }
    if (!isPasswordMatching) {
      setErrorMessage('Passwords do not match. Please verify both password fields.');
      return;
    }

    setLoading(true);
    const { error, requiresOtp } = await signUpWithPassword(
      email.trim(),
      password,
      fullName.trim(),
      phone.trim(),
      country.trim()
    );
    setLoading(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    if (requiresOtp) {
      setOtpPurpose('register');
      setIsOtpSent(true);
      setCountdown(60);
      setCanResend(false);
      setSuccessMessage(
        `A 6-digit Brevo confirmation OTP has been sent to ${email.trim()}. Enter it below to activate your account.`
      );
    }
  };

  // Step 1 (Sign In): Email & Password ONLY -> validate -> dispatch Brevo OTP reconfirmation
  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isEmailValid) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMessage('Please enter your account password.');
      return;
    }

    setLoading(true);
    const { error, requiresOtp } = await signInWithPassword(email.trim(), password);
    setLoading(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    if (requiresOtp) {
      setOtpPurpose('signin');
      setIsOtpSent(true);
      setCountdown(60);
      setCanResend(false);
      setSuccessMessage(
        `Credentials verified. A 6-digit Brevo OTP reconfirmation code has been sent to ${email.trim()}.`
      );
    }
  };

  // Step 2 (Both Register & Sign-In): Verify 6-digit Brevo OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (otpCode.trim().length < 6) {
      setErrorMessage('Please enter the 6-digit OTP code from your email.');
      return;
    }

    setLoading(true);
    const { error } = await verifyEmailOtp(
      email.trim(),
      otpCode.trim(),
      otpPurpose === 'register' ? 'signup' : 'email'
    );
    setLoading(false);

    if (error) {
      setErrorMessage(error);
    }
  };

  const handleResendOtp = async () => {
    setErrorMessage(null);
    setLoading(true);
    const { error } = await sendEmailOtp(email.trim(), fullName.trim() || 'Founder');
    setLoading(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setCountdown(60);
      setCanResend(false);
      setSuccessMessage(`A fresh 6-digit Brevo OTP was sent to ${email.trim()}.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050505]/85 dark:bg-[#050505]/85 light:bg-[#F7F1E5]/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] shadow-2xl p-6 sm:p-8 font-mono text-left space-y-5">
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-2 rounded-full text-[#A7A7AD] hover:text-[#F5F5F5] hover:bg-white/5 transition-colors"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold">
              {isOtpSent ? 'BREVO 2-STEP OTP CONFIRMATION' : authMode === 'register' ? 'NEW FOUNDER REGISTRATION' : 'FOUNDER SIGN IN'}
            </span>
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            {isOtpSent
              ? 'Verify Email OTP'
              : authMode === 'register'
              ? 'Create encrypted account'
              : 'Sign in with password'}
          </h2>
          <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
            {isOtpSent
              ? `Enter the 6-digit Brevo security code sent to ${email}.`
              : authMode === 'register'
              ? 'New founders verify via Brevo OTP. Personal fields are AES-256-GCM encrypted.'
              : 'Existing users sign in with email & password, followed by Brevo OTP reconfirmation.'}
          </p>
        </div>

        {/* Mode Switcher (Hidden during active OTP step to prevent accidental reset) */}
        {!isOtpSent && (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-white/5 dark:bg-white/5 light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className={`py-2.5 text-sm font-medium rounded-lg transition-all ${
                authMode === 'signin'
                  ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] font-bold shadow-sm'
                  : 'text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] hover:text-[#F5F5F5]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className={`py-2.5 text-sm font-medium rounded-lg transition-all ${
                authMode === 'register'
                  ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] font-bold shadow-sm'
                  : 'text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] hover:text-[#F5F5F5]'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm text-emerald-400 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* STEP 2: BREVO 6-DIGIT OTP VERIFICATION (REQUIRED FOR BOTH REGISTER & SIGN IN) */}
        {isOtpSent ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block font-bold">
                6-Digit Brevo OTP Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-[#B8A7FF]/40 dark:border-[#B8A7FF]/40 light:border-[#D6AA35]/60 rounded-xl pl-10 pr-4 py-3 text-xl tracking-[0.4em] text-center font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:ring-2 focus:ring-[#B8A7FF]/30"
                />
              </div>
              <p className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] text-center">
                Sent via Brevo to {email}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length < 6}
              className="w-full py-3.5 rounded-full text-sm font-mono font-bold tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{otpPurpose === 'register' ? 'CONFIRM & CREATE ACCOUNT' : 'RECONFIRM & SIGN IN'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs pt-2 text-[#A7A7AD]">
              <button
                type="button"
                onClick={() => {
                  setIsOtpSent(false);
                  setOtpCode('');
                  setSuccessMessage(null);
                  setErrorMessage(null);
                }}
                className="underline hover:text-[#F5F5F5] transition-colors"
              >
                ← Back
              </button>

              {canResend ? (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold hover:underline"
                >
                  Resend Brevo OTP
                </button>
              ) : (
                <span>Resend in {countdown}s</span>
              )}
            </div>
          </form>
        ) : authMode === 'register' ? (
          /* REGISTER FORM (Step 1) */
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#74747B] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className={`w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border ${
                    fullName.length > 0 && !isNameValid ? 'border-red-500/60' : 'border-white/15 dark:border-white/15 light:border-[#E6D9C4]'
                  } rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#74747B] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="founder@domain.com"
                  className={`w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border ${
                    email.length > 0 && !isEmailValid ? 'border-red-500/60' : 'border-white/15 dark:border-white/15 light:border-[#E6D9C4]'
                  } rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                  Phone (Encrypted)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#74747B] absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] rounded-xl pl-9 pr-3 py-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                  Country (Encrypted)
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-[#74747B] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={country}
                    onChange={e => setCountry(e.target.value)}
                    placeholder="India / US"
                    className="w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] rounded-xl pl-9 pr-3 py-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#74747B] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>

              {password.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5 p-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-[#F7F1E5] text-xs mt-1.5">
                  <div className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-400' : 'text-[#A7A7AD]'}`}>
                    {hasMinLength ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-[#74747B]" />}
                    8+ characters
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasUpper ? 'text-emerald-400' : 'text-[#A7A7AD]'}`}>
                    {hasUpper ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-[#74747B]" />}
                    1 Uppercase
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasLower ? 'text-emerald-400' : 'text-[#A7A7AD]'}`}>
                    {hasLower ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-[#74747B]" />}
                    1 Lowercase
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasNumber ? 'text-emerald-400' : 'text-[#A7A7AD]'}`}>
                    {hasNumber ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-[#74747B]" />}
                    1 Number
                  </div>
                  <div className={`flex items-center gap-1.5 col-span-2 ${hasSpecial ? 'text-emerald-400' : 'text-[#A7A7AD]'}`}>
                    {hasSpecial ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-[#74747B]" />}
                    1 Special character (!@#$%)
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#74747B] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border ${
                    confirmPassword.length > 0 && !isPasswordMatching
                      ? 'border-red-500/60'
                      : 'border-white/15 dark:border-white/15 light:border-[#E6D9C4]'
                  } rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isNameValid || !isEmailValid || !isPasswordStrong || !isPasswordMatching}
              className="w-full py-3.5 rounded-full text-sm font-mono font-bold tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>SEND BREVO VERIFICATION OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* SIGN IN FORM (Step 1: Email & Password ONLY -> triggers Brevo OTP Reconfirmation) */
          <form onSubmit={handlePasswordSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#74747B] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="founder@domain.com"
                  className="w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase tracking-wider text-[#A7A7AD] block font-bold">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#74747B] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFFFFF] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#B8A7FF]/10 border border-[#B8A7FF]/25 text-xs text-[#E8E2FF] dark:text-[#E8E2FF] light:text-[#304B32]">
              After password check, a 6-digit OTP is emailed via Brevo to reconfirm sign-in.
            </div>

            <button
              type="submit"
              disabled={loading || !isEmailValid || password.length < 6}
              className="w-full py-3.5 rounded-full text-sm font-mono font-bold tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>VERIFY PASSWORD & SEND OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Security Status Bar */}
        <div className="pt-3 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4] flex items-center justify-between text-xs text-[#A7A7AD]">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>AES-256-GCM Encrypted • Brevo OTP</span>
          </div>
          <span className="font-mono text-xs text-[#74747B]">Genesis Auth</span>
        </div>
      </div>
    </div>
  );
};
