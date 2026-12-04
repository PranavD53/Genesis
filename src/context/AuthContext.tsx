import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
/** The signed-in founder (the shape the app has always used, kept after dropping the Supabase SDK). */
export interface User {
  id: string;
  email?: string;
  aud: string;
  created_at: string;
  app_metadata: { provider?: string };
  user_metadata: { full_name?: string };
}
import { upsertEncryptedProfile, logAuditEvent, deleteAccountData } from '../services/dataService';
import {
  apiFetch,
  ApiError,
  getSessionToken,
  setSessionToken,
  isStorageUnavailable,
  SESSION_EXPIRED_EVENT
} from '../services/http';
import { toast } from '../services/toast';
import { track } from '../services/metrics';

export type AuthMode = 'signin' | 'register';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthModalOpen: boolean;
  authMode: AuthMode;
  isAccountSettingsOpen: boolean;
  openAuthModal: (mode?: AuthMode, onAuthSuccess?: () => void) => void;
  closeAuthModal: () => void;
  openAccountSettings: () => void;
  closeAccountSettings: () => void;
  sendEmailOtp: (email: string, recipientName?: string) => Promise<{ error: string | null }>;
  verifyEmailOtp: (
    email: string,
    token: string,
    type?: 'email' | 'signup',
    trustDevice?: boolean
  ) => Promise<{ error: string | null }>;
  signUpWithPassword: (
    email: string,
    password: string,
    fullName?: string,
    phone?: string,
    country?: string
  ) => Promise<{ error: string | null; requiresOtp?: boolean }>;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; requiresOtp?: boolean }>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  /** Whether this browser is trusted to skip the email code for the signed-in account. */
  isDeviceTrusted: boolean;
  forgetTrustedDevice: () => void;
  deleteAccount: () => Promise<{ error: string | null }>;
}

/** Kept in memory only (never persisted) so "Resend code" can re-run the same request. */
interface PendingAuthRequest {
  mode: AuthMode;
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  country?: string;
}

interface ServerUser {
  id: string;
  email: string;
  fullName: string;
  createdAt?: string;
}

const CACHED_USER_KEY = 'genesis_auth_user';
/** Lets this browser skip the email code for 30 days (password still required). Not a session. */
const TRUSTED_DEVICE_KEY = 'genesis_trusted_device';

function readTrustedDevice(email: string): string | undefined {
  try {
    const stored = JSON.parse(localStorage.getItem(TRUSTED_DEVICE_KEY) || 'null');
    return stored && stored.email === email && typeof stored.token === 'string' ? stored.token : undefined;
  } catch {
    return undefined;
  }
}

function writeTrustedDevice(email: string, token: string | null): void {
  try {
    if (token) localStorage.setItem(TRUSTED_DEVICE_KEY, JSON.stringify({ email, token }));
    else localStorage.removeItem(TRUSTED_DEVICE_KEY);
  } catch {
    // ignore storage errors
  }
}

function toUser(u: ServerUser): User {
  return {
    id: u.id,
    email: u.email,
    aud: 'authenticated',
    created_at: u.createdAt || new Date().toISOString(),
    app_metadata: { provider: 'email_password_otp' },
    user_metadata: { full_name: u.fullName }
  };
}

function errorText(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  return fallback;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Password verification, OTP generation/verification and email delivery all happen on the
 * Genesis server. The browser only holds the signed session token it receives afterwards.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState<boolean>(false);
  const onAuthSuccessRef = useRef<(() => void) | null>(null);
  const [trustVersion, setTrustVersion] = useState(0);
  const isDeviceTrusted = Boolean(user?.email && readTrustedDevice(user.email.toLowerCase()));
  void trustVersion; // bumping it re-reads localStorage above
  const forgetTrustedDevice = () => {
    writeTrustedDevice('', null);
    setTrustVersion(v => v + 1);
  };
  const pendingRef = useRef<PendingAuthRequest | null>(null);

  const establishSession = async (token: string, serverUser: ServerUser, isNewAccount: boolean) => {
    setSessionToken(token);
    const verifiedUser = toUser(serverUser);
    setUser(verifiedUser);
    localStorage.setItem(CACHED_USER_KEY, JSON.stringify(verifiedUser));

    track(isNewAccount ? 'signup_completed' : 'signin_completed');
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (isNewAccount) {
      await upsertEncryptedProfile(verifiedUser.id, {
        fullName: serverUser.fullName,
        phone: pending?.phone || '',
        country: pending?.country || ''
      }).catch(err => console.warn('Profile save notice:', err));
    }
    await logAuditEvent(verifiedUser.id, isNewAccount ? 'register_otp_verified' : 'signin_otp_verified', {
      email: verifiedUser.email
    });
  };

  useEffect(() => {
    // Remove data written by earlier builds that kept password digests and OTP codes in the browser.
    try {
      localStorage.removeItem('genesis_registered_accounts');
      sessionStorage.removeItem('genesis_pending_auth_challenge');
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('genesis_pending_otp_')) sessionStorage.removeItem(k);
      }
    } catch {
      // ignore
    }

    const params = new URLSearchParams(window.location.search);
    const linkCode = params.get('token');
    const linkEmail = params.get('email');

    const restore = async () => {
      // 1-click link from the verification email (?token=CODE&email=...)
      if (linkCode && linkEmail) {
        window.history.replaceState(null, '', window.location.pathname);
        try {
          const res = await apiFetch<{ token: string; user: ServerUser; isNewAccount: boolean }>(
            '/api/auth/verify-otp',
            { body: { email: linkEmail, code: linkCode } }
          );
          await establishSession(res.token, res.user, res.isNewAccount);
          return;
        } catch (err) {
          console.warn('Email link verification notice:', errorText(err, 'link expired'));
        }
      }

      if (!getSessionToken()) {
        localStorage.removeItem(CACHED_USER_KEY);
        return;
      }
      try {
        const { user: sessionUser } = await apiFetch<{ user: ServerUser }>('/api/auth/session');
        const cached = (() => {
          try {
            return JSON.parse(localStorage.getItem(CACHED_USER_KEY) || 'null') as User | null;
          } catch {
            return null;
          }
        })();
        setUser(toUser({ ...sessionUser, createdAt: cached?.id === sessionUser.id ? cached.created_at : undefined }));
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setSessionToken(null);
          localStorage.removeItem(CACHED_USER_KEY);
        } else {
          // Server temporarily unreachable: keep the cached identity for the UI.
          try {
            const cached = localStorage.getItem(CACHED_USER_KEY);
            if (cached) setUser(JSON.parse(cached));
          } catch {
            // ignore
          }
        }
      }
    };

    restore().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => {
      if (!getSessionToken()) return;
      setSessionToken(null);
      setUser(null);
      localStorage.removeItem(CACHED_USER_KEY);
      setIsAccountSettingsOpen(false);
      toast.error('Your session has expired. Please sign in again.', {
        action: { label: 'Sign in', onClick: () => openAuthModalRef.current('signin') }
      });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const openAuthModal = (mode: AuthMode = 'signin', onAuthSuccess?: () => void) => {
    setAuthMode(mode);
    // Switching tabs inside an open modal must not drop the pending post-login action.
    if (onAuthSuccess) onAuthSuccessRef.current = onAuthSuccess;
    else if (!isAuthModalOpen) onAuthSuccessRef.current = null;
    setIsAuthModalOpen(true);
  };

  const openAuthModalRef = useRef(openAuthModal);
  openAuthModalRef.current = openAuthModal;

  const closeAuthModal = () => {
    pendingRef.current = null;
    onAuthSuccessRef.current = null;
    setIsAuthModalOpen(false);
  };

  const openAccountSettings = () => setIsAccountSettingsOpen(true);
  const closeAccountSettings = () => setIsAccountSettingsOpen(false);

  const finishSignIn = () => {
    setIsAuthModalOpen(false);
    const cb = onAuthSuccessRef.current;
    onAuthSuccessRef.current = null;
    cb?.();
  };

  const requestOtp = async (pending: PendingAuthRequest): Promise<{ error: string | null; requiresOtp?: boolean }> => {
    try {
      const res = await apiFetch<{ ok: boolean; trusted?: boolean; token?: string; user?: ServerUser }>(
        '/api/auth/request-otp',
        {
          body: {
            mode: pending.mode,
            email: pending.email,
            password: pending.password,
            fullName: pending.fullName,
            deviceToken: pending.mode === 'signin' ? readTrustedDevice(pending.email) : undefined
          },
          timeoutMs: 20000
        }
      );
      if (res.trusted && res.token && res.user) {
        await establishSession(res.token, res.user, false);
        finishSignIn();
        return { error: null, requiresOtp: false };
      }
      pendingRef.current = pending;
      return { error: null, requiresOtp: true };
    } catch (err) {
      return { error: errorText(err, 'Could not reach the Genesis server. Please try again.') };
    }
  };

  /** Resend the verification code for the request currently in progress. */
  const sendEmailOtp = async (_email: string, _recipientName?: string): Promise<{ error: string | null }> => {
    if (!pendingRef.current) return { error: 'Please go back and submit your details again.' };
    const { error } = await requestOtp(pendingRef.current);
    return { error };
  };

  const verifyEmailOtp = async (
    email: string,
    token: string,
    _type: 'email' | 'signup' = 'email',
    trustDevice = false
  ): Promise<{ error: string | null }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await apiFetch<{ token: string; user: ServerUser; isNewAccount: boolean; deviceToken?: string }>(
        '/api/auth/verify-otp',
        { body: { email: cleanEmail, code: token.trim(), trustDevice } }
      );
      if (res.deviceToken) {
        writeTrustedDevice(cleanEmail, res.deviceToken);
        setTrustVersion(v => v + 1);
      }
      await establishSession(res.token, res.user, res.isNewAccount);
      finishSignIn();
      return { error: null };
    } catch (err) {
      return { error: errorText(err, 'Verification failed. Please try again.') };
    }
  };

  const signUpWithPassword = async (
    email: string,
    password: string,
    fullName?: string,
    phone?: string,
    country?: string
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    return requestOtp({
      mode: 'register',
      email: cleanEmail,
      password,
      fullName: fullName?.trim() || cleanEmail.split('@')[0],
      phone: phone?.trim() || '',
      country: country?.trim() || ''
    });
  };

  const signInWithPassword = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    return requestOtp({ mode: 'signin', email: cleanEmail, password, fullName: '' });
  };

  /** Always reports success for a valid email, so it can't be used to discover accounts. */
  const requestPasswordReset = async (email: string): Promise<{ error: string | null }> => {
    try {
      await apiFetch('/api/auth/request-reset', { body: { email: email.trim().toLowerCase() }, timeoutMs: 20000 });
      return { error: null };
    } catch (err) {
      return { error: errorText(err, 'Could not reach the Genesis server. Please try again.') };
    }
  };

  /** Sets the new password and signs the user straight in. */
  const resetPassword = async (email: string, code: string, newPassword: string): Promise<{ error: string | null }> => {
    try {
      const res = await apiFetch<{ token: string; user: ServerUser; isNewAccount: boolean }>('/api/auth/reset-password', {
        body: { email: email.trim().toLowerCase(), code: code.trim(), newPassword }
      });
      pendingRef.current = null;
      await establishSession(res.token, res.user, false);
      await logAuditEvent(res.user.id, 'password_reset');
      writeTrustedDevice('', null); // the old trust was revoked by the password change anyway
      finishSignIn();
      return { error: null };
    } catch (err) {
      return { error: errorText(err, 'Password reset failed. Please try again.') };
    }
  };

  const clearLocalSession = () => {
    pendingRef.current = null;
    setSessionToken(null);
    setUser(null);
    localStorage.removeItem(CACHED_USER_KEY);
    localStorage.removeItem('genesis_latest_venture');
    setIsAccountSettingsOpen(false);
  };

  const deleteAccount = async (): Promise<{ error: string | null }> => {
    if (!user) return { error: 'No user signed in' };
    const currentUserId = user.id;

    try {
      await deleteAccountData();
    } catch (err) {
      if (!isStorageUnavailable(err)) {
        return { error: errorText(err, 'Could not delete your cloud data. Please try again.') };
      }
    }

    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.includes(currentUserId)) localStorage.removeItem(k);
    }
    writeTrustedDevice('', null);
    clearLocalSession();
    return { error: null };
  };

  const signOut = async (): Promise<void> => {
    if (user?.id) await logAuditEvent(user.id, 'user_signed_out');
    clearLocalSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthModalOpen,
        authMode,
        isAccountSettingsOpen,
        openAuthModal,
        closeAuthModal,
        openAccountSettings,
        closeAccountSettings,
        sendEmailOtp,
        verifyEmailOtp,
        signUpWithPassword,
        signInWithPassword,
        requestPasswordReset,
        resetPassword,
        signOut,
        isDeviceTrusted,
        forgetTrustedDevice,
        deleteAccount
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
