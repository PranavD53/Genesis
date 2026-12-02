import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import {
  supabase,
  isSupabaseConfigured,
  upsertEncryptedProfile,
  logAuditEvent
} from '../services/supabaseClient';
import { sendAccessEmailViaBrevo } from '../services/emailService';

export type AuthMode = 'signin' | 'register';

interface PendingAuthChallenge {
  mode: AuthMode;
  email: string;
  user: User;
  passwordDigest: string;
  fullName: string;
  phone?: string;
  country?: string;
}

interface StoredAccountEntry {
  userId: string;
  fullName: string;
  passwordDigest: string;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAuthModalOpen: boolean;
  authMode: AuthMode;
  isAccountSettingsOpen: boolean;
  openAuthModal: (mode?: AuthMode, onAuthSuccess?: () => void) => void;
  closeAuthModal: () => void;
  openAccountSettings: () => void;
  closeAccountSettings: () => void;
  sendEmailOtp: (email: string, recipientName?: string) => Promise<{ error: string | null }>;
  verifyEmailOtp: (email: string, token: string, type?: 'email' | 'signup') => Promise<{ error: string | null }>;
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
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ error: string | null }>;
}

const REGISTERED_ACCOUNTS_KEY = 'genesis_registered_accounts';
const PENDING_CHALLENGE_KEY = 'genesis_pending_auth_challenge';

async function hashPassword(password: string, email: string): Promise<string> {
  try {
    const data = new TextEncoder().encode(`genesis:${email.toLowerCase().trim()}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return btoa(`${email.toLowerCase()}:${password}`);
  }
}

function getLocalRegisteredAccounts(): Record<string, StoredAccountEntry> {
  try {
    const raw = localStorage.getItem(REGISTERED_ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalRegisteredAccount(email: string, entry: StoredAccountEntry): void {
  try {
    const current = getLocalRegisteredAccounts();
    current[email.toLowerCase().trim()] = entry;
    localStorage.setItem(REGISTERED_ACCOUNTS_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * AuthProvider uses Brevo as the primary & ONLY email/OTP sender,
 * and uses Supabase strictly for database & profile storage (no supabase.auth calls).
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState<boolean>(false);
  const [onAuthSuccessCallback, setOnAuthSuccessCallback] = useState<(() => void) | null>(null);

  const pendingChallengeRef = useRef<PendingAuthChallenge | null>(null);

  const commitVerifiedSession = async (
    verifiedUser: User,
    extras: { mode: AuthMode; fullName: string; phone?: string; country?: string; passwordDigest: string }
  ) => {
    setUser(verifiedUser);
    setSession(null);
    localStorage.setItem('genesis_auth_user', JSON.stringify(verifiedUser));

    if (verifiedUser.email) {
      saveLocalRegisteredAccount(verifiedUser.email, {
        userId: verifiedUser.id,
        fullName: extras.fullName,
        passwordDigest: extras.passwordDigest,
        createdAt: verifiedUser.created_at || new Date().toISOString()
      });

      // Persist account identity row in Supabase storage (public.app_users)
      fetch('/api/auth/storage-commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: verifiedUser.id,
          email: verifiedUser.email,
          fullName: extras.fullName,
          passwordDigest: extras.passwordDigest
        })
      }).catch(() => {});
    }

    await upsertEncryptedProfile(verifiedUser.id, {
      fullName: extras.fullName,
      phone: extras.phone,
      country: extras.country
    });

    await logAuditEvent(
      verifiedUser.id,
      extras.mode === 'register' ? 'register_brevo_otp_verified' : 'signin_brevo_otp_reconfirmed',
      { email: verifiedUser.email }
    );
  };

  useEffect(() => {
    try {
      const savedChallenge = sessionStorage.getItem(PENDING_CHALLENGE_KEY);
      if (savedChallenge) {
        pendingChallengeRef.current = JSON.parse(savedChallenge);
      }
    } catch {
      // ignore
    }

    // Handle 1-click Brevo link (?token=...&email=...)
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const email = params.get('email');

      if (token && email) {
        const cleanEmail = email.trim().toLowerCase();
        const pendingKey = 'genesis_pending_otp_' + cleanEmail;
        const pending = sessionStorage.getItem(pendingKey);

        if (pending) {
          const { code, expiry } = JSON.parse(pending);
          if (Date.now() < expiry && code === token.trim()) {
            const challenge = pendingChallengeRef.current;
            const magicUser: User =
              challenge && challenge.email.toLowerCase() === cleanEmail
                ? challenge.user
                : {
                    id: crypto.randomUUID(),
                    app_metadata: { provider: 'brevo_otp' },
                    user_metadata: { full_name: cleanEmail.split('@')[0] },
                    aud: 'authenticated',
                    created_at: new Date().toISOString(),
                    email: email.trim()
                  };

            sessionStorage.removeItem(pendingKey);
            sessionStorage.removeItem(PENDING_CHALLENGE_KEY);
            pendingChallengeRef.current = null;
            window.history.replaceState(null, '', window.location.pathname);
            commitVerifiedSession(magicUser, {
              mode: challenge?.mode || 'signin',
              fullName: challenge?.fullName || cleanEmail.split('@')[0],
              phone: challenge?.phone,
              country: challenge?.country,
              passwordDigest: challenge?.passwordDigest || ''
            }).finally(() => setLoading(false));
            return;
          }
        }
      }
    } catch (e) {
      console.warn('OTP link check notice:', e);
    }

    try {
      const localSavedUser = localStorage.getItem('genesis_auth_user');
      if (localSavedUser) {
        setUser(JSON.parse(localSavedUser));
      }
    } catch {
      // ignore
    }

    setLoading(false);
  }, []);

  const openAuthModal = (mode: AuthMode = 'signin', onAuthSuccess?: () => void) => {
    setAuthMode(mode);
    setOnAuthSuccessCallback(onAuthSuccess ? () => onAuthSuccess : null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    pendingChallengeRef.current = null;
    sessionStorage.removeItem(PENDING_CHALLENGE_KEY);
    setIsAuthModalOpen(false);
    setOnAuthSuccessCallback(null);
  };

  const openAccountSettings = () => setIsAccountSettingsOpen(true);
  const closeAccountSettings = () => setIsAccountSettingsOpen(false);

  /**
   * Dispatch a 6-digit OTP code exclusively via Brevo
   */
  const sendEmailOtp = async (
    email: string,
    recipientName: string = 'Founder'
  ): Promise<{ error: string | null }> => {
    const cleanEmail = email.trim();
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const magicLink = `${window.location.origin}/?token=${otpCode}&email=${encodeURIComponent(cleanEmail)}`;

    try {
      sessionStorage.setItem(
        'genesis_pending_otp_' + cleanEmail.toLowerCase(),
        JSON.stringify({
          code: otpCode,
          expiry: Date.now() + 15 * 60 * 1000
        })
      );
    } catch (e) {
      console.warn('Failed to cache pending OTP:', e);
    }

    const emailResult = await sendAccessEmailViaBrevo(cleanEmail, otpCode, magicLink, recipientName);
    if (emailResult.success) {
      return { error: null };
    }
    return { error: emailResult.error || 'Brevo could not send your verification OTP email.' };
  };

  /**
   * Verify 6-digit Brevo OTP before completing registration or sign-in
   */
  const verifyEmailOtp = async (
    email: string,
    token: string,
    type: 'email' | 'signup' = 'email'
  ): Promise<{ error: string | null }> => {
    const cleanEmail = email.trim();
    const cleanToken = token.trim();

    try {
      const pendingKey = 'genesis_pending_otp_' + cleanEmail.toLowerCase();
      const pending = sessionStorage.getItem(pendingKey);
      if (pending) {
        const { code, expiry } = JSON.parse(pending);
        if (Date.now() >= expiry) {
          return { error: 'Your Brevo OTP code has expired. Please request a new code.' };
        }
        if (code !== cleanToken) {
          return { error: 'Incorrect 6-digit Brevo OTP code. Please try again.' };
        }

        sessionStorage.removeItem(pendingKey);
        const challenge = pendingChallengeRef.current;
        pendingChallengeRef.current = null;
        sessionStorage.removeItem(PENDING_CHALLENGE_KEY);

        const verifiedUser: User =
          challenge && challenge.email.toLowerCase() === cleanEmail.toLowerCase()
            ? challenge.user
            : {
                id: crypto.randomUUID(),
                app_metadata: { provider: 'brevo_otp' },
                user_metadata: { full_name: cleanEmail.split('@')[0] },
                aud: 'authenticated',
                created_at: new Date().toISOString(),
                email: cleanEmail
              };

        await commitVerifiedSession(verifiedUser, {
          mode: challenge?.mode || (type === 'signup' ? 'register' : 'signin'),
          fullName: challenge?.fullName || cleanEmail.split('@')[0],
          phone: challenge?.phone,
          country: challenge?.country,
          passwordDigest: challenge?.passwordDigest || ''
        });

        setIsAuthModalOpen(false);
        if (onAuthSuccessCallback) {
          onAuthSuccessCallback();
          setOnAuthSuccessCallback(null);
        }
        return { error: null };
      }
    } catch (e) {
      console.warn('Brevo OTP verification notice:', e);
    }

    return { error: 'No active Brevo OTP challenge found. Request a new code.' };
  };

  /**
   * Register NEW founder -> check duplicate in Supabase storage & local registry -> send Brevo OTP
   */
  const signUpWithPassword = async (
    email: string,
    password: string,
    fullName?: string,
    phone?: string,
    country?: string
  ): Promise<{ error: string | null; requiresOtp?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName?.trim() || cleanEmail.split('@')[0];

    const localRegistry = getLocalRegisteredAccounts();
    if (localRegistry[cleanEmail]) {
      return { error: 'This email is already registered. Existing users cannot register again — please sign in.' };
    }

    // Check Supabase Storage (public.app_users) via /api/auth/check-user
    try {
      const checkRes = await fetch('/api/auth/check-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      if (checkRes.ok) {
        const checkJson = await checkRes.json();
        if (checkJson.exists) {
          return { error: 'This email is already registered. Existing users cannot register again — please sign in.' };
        }
      }
    } catch {
      // ignore if proxy unreachable
    }

    const passwordDigest = await hashPassword(password, cleanEmail);
    const resolvedUser: User = {
      id: crypto.randomUUID(),
      app_metadata: { provider: 'brevo_otp_storage' },
      user_metadata: { full_name: cleanName },
      aud: 'authenticated',
      created_at: new Date().toISOString(),
      email: email.trim()
    };

    const challenge: PendingAuthChallenge = {
      mode: 'register',
      email: email.trim(),
      user: resolvedUser,
      passwordDigest,
      fullName: cleanName,
      phone: phone?.trim() || '',
      country: country?.trim() || ''
    };
    pendingChallengeRef.current = challenge;
    sessionStorage.setItem(PENDING_CHALLENGE_KEY, JSON.stringify(challenge));

    // Send mandatory OTP exclusively via Brevo
    const otpRes = await sendEmailOtp(email.trim(), cleanName);
    if (otpRes.error) {
      pendingChallengeRef.current = null;
      sessionStorage.removeItem(PENDING_CHALLENGE_KEY);
      return { error: otpRes.error };
    }

    return { error: null, requiresOtp: true };
  };

  /**
   * Sign In EXISTING founder with Email & Password ONLY -> verify against Supabase storage / local digest -> send Brevo OTP
   */
  const signInWithPassword = async (
    email: string,
    password: string
  ): Promise<{ error: string | null; requiresOtp?: boolean }> => {
    const cleanEmail = email.trim();
    const lowerEmail = cleanEmail.toLowerCase();
    const passwordDigest = await hashPassword(password, lowerEmail);
    const localRegistry = getLocalRegisteredAccounts();
    const localEntry = localRegistry[lowerEmail];

    let verifiedUser: User | null = null;
    let verifiedFullName = localEntry?.fullName || cleanEmail.split('@')[0];

    // Check stored credentials in Supabase Postgres storage (public.app_users)
    try {
      const remoteRes = await fetch('/api/auth/storage-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: lowerEmail, passwordDigest })
      });
      if (remoteRes.ok) {
        const remote = await remoteRes.json();
        if (remote.checkedRemote && remote.found) {
          if (!remote.valid) {
            return { error: 'Incorrect password for this account.' };
          }
          verifiedFullName = remote.user?.fullName || verifiedFullName;
          verifiedUser = {
            id: remote.user.id,
            app_metadata: { provider: 'brevo_otp_storage' },
            user_metadata: { full_name: verifiedFullName },
            aud: 'authenticated',
            created_at: remote.user.createdAt || new Date().toISOString(),
            email: cleanEmail
          };
        }
      }
    } catch {
      // fall through to local registered store
    }

    if (!verifiedUser) {
      if (!localEntry) {
        return { error: 'No registered account found for this email. Please register first.' };
      }
      if (localEntry.passwordDigest !== passwordDigest) {
        return { error: 'Incorrect password. Please check your password and try again.' };
      }
      verifiedUser = {
        id: localEntry.userId,
        app_metadata: { provider: 'brevo_otp_storage' },
        user_metadata: { full_name: localEntry.fullName },
        aud: 'authenticated',
        created_at: localEntry.createdAt,
        email: cleanEmail
      };
    }

    const challenge: PendingAuthChallenge = {
      mode: 'signin',
      email: cleanEmail,
      user: verifiedUser,
      passwordDigest,
      fullName: verifiedFullName
    };
    pendingChallengeRef.current = challenge;
    sessionStorage.setItem(PENDING_CHALLENGE_KEY, JSON.stringify(challenge));

    // Mandatory Brevo OTP reconfirmation for every sign-in
    const otpRes = await sendEmailOtp(cleanEmail, verifiedFullName);
    if (otpRes.error) {
      pendingChallengeRef.current = null;
      sessionStorage.removeItem(PENDING_CHALLENGE_KEY);
      return { error: otpRes.error };
    }

    return { error: null, requiresOtp: true };
  };

  /**
   * Delete Account & All Stored Data Permanently
   */
  const deleteAccount = async (): Promise<{ error: string | null }> => {
    if (!user) return { error: 'No user signed in' };
    const currentUserId = user.id;
    const currentEmail = user.email?.toLowerCase().trim();

    try {
      await logAuditEvent(currentUserId, 'account_deleted');
      if (isSupabaseConfigured() && supabase) {
        await supabase.from('cofounder_messages').delete().eq('user_id', currentUserId);
        await supabase.from('notifications').delete().eq('user_id', currentUserId);
        await supabase.from('ventures').delete().eq('user_id', currentUserId);
        await supabase.from('profiles').delete().eq('id', currentUserId);
        await supabase.from('app_users').delete().eq('id', currentUserId);
      }
    } catch (err) {
      console.warn('Failed to delete Supabase stored data:', err);
    } finally {
      if (currentEmail) {
        const reg = getLocalRegisteredAccounts();
        delete reg[currentEmail];
        localStorage.setItem(REGISTERED_ACCOUNTS_KEY, JSON.stringify(reg));
      }
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.includes(currentUserId)) {
          localStorage.removeItem(k);
        }
      }
      setUser(null);
      setSession(null);
      localStorage.removeItem('genesis_auth_user');
      localStorage.removeItem('genesis_latest_venture');
      setIsAccountSettingsOpen(false);
    }

    return { error: null };
  };

  const signOut = async (): Promise<void> => {
    const currentUserId = user?.id;
    pendingChallengeRef.current = null;
    sessionStorage.removeItem(PENDING_CHALLENGE_KEY);

    if (currentUserId) {
      await logAuditEvent(currentUserId, 'user_signed_out');
    }

    setUser(null);
    setSession(null);
    localStorage.removeItem('genesis_auth_user');
    localStorage.removeItem('genesis_latest_venture');
    setIsAccountSettingsOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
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
        signOut,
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
