import React, { useEffect, useState } from 'react';
import { useDialog } from '../../hooks/useDialog';
import { useAuth } from '../../context/AuthContext';
import { useVenture } from '../../context/VentureContext';
import {
  fetchDecryptedProfile,
  upsertEncryptedProfile,
  logAuditEvent
} from '../../services/dataService';
import {
  X,
  Mail,
  ShieldCheck,
  Calendar,
  LogOut,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Lock,
  Save,
  CheckCircle2,
  Phone,
  Globe
} from 'lucide-react';

export const AccountSettingsModal: React.FC = () => {
  const {
    user,
    isAccountSettingsOpen,
    closeAccountSettings,
    signOut,
    deleteAccount,
    isDeviceTrusted,
    forgetTrustedDevice
  } = useAuth();
  const { resetVenture, businesses } = useVenture();

  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAccountSettingsOpen || !user) return;
    setSavedNotice(null);
    fetchDecryptedProfile(user.id, user.user_metadata?.full_name || '').then(profile => {
      setPhone(profile.phone);
      setCountry(profile.country);
      setPersonalNotes(profile.personalNotes);
    });
  }, [isAccountSettingsOpen, user]);

  const closeSettings = () => {
    setConfirmDelete(false);
    closeAccountSettings();
  };
  const dialogRef = useDialog<HTMLDivElement>(isAccountSettingsOpen && !!user, closeSettings);

  if (!isAccountSettingsOpen || !user) return null;

  const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Founder';
  const email = user.email || 'founder@venture.com';
  const provider = user.app_metadata?.provider || 'Email + Brevo OTP';
  const userInitial = displayName.charAt(0).toUpperCase();

  const createdDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : 'Recent';

  const handleSaveEncryptedProfile = async () => {
    setSavingProfile(true);
    setErrorMessage(null);
    setSavedNotice(null);
    try {
      await upsertEncryptedProfile(user.id, {
        fullName: displayName,
        phone,
        country,
        personalNotes
      });
      await logAuditEvent(user.id, 'encrypted_profile_updated');
      setSavedNotice('Personal data AES-256-GCM encrypted & stored cleanly.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to save encrypted profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setErrorMessage(null);
    const { error } = await deleteAccount();
    setIsDeleting(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setConfirmDelete(false);
      resetVenture('opening');
      closeAccountSettings();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center sm:p-4 bg-[#050505]/85 dark:bg-[#050505]/85 light:bg-[#F7F1E5]/85 backdrop-blur-md animate-in fade-in duration-200"
      onMouseDown={e => {
        if (e.target === e.currentTarget) closeSettings();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Account settings"
        tabIndex={-1}
        className="relative w-full sm:max-w-lg h-full sm:h-auto sm:max-h-[92vh] overflow-y-auto overscroll-contain sm:rounded-3xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] sm:border border-white/15 dark:border-white/15 light:border-[#E6D9C4] shadow-2xl p-6 sm:p-8 font-mono text-left space-y-5">
        <button
          type="button"
          onClick={closeSettings}
          className="absolute top-5 right-5 p-2 rounded-full text-[#A7A7AD] hover:text-[#F5F5F5] hover:bg-white/5 transition-colors"
          title="Close"
          aria-label="Close account settings"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold">
              ENCRYPTED FOUNDER ACCOUNT
            </span>
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            Personal Account Settings
          </h2>
          <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
            Personal details are encrypted at rest and decrypted only for your private session ({businesses.length} active {businesses.length === 1 ? 'business' : 'businesses'}).
          </p>
        </div>

        {errorMessage && (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {savedNotice && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-sm text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{savedNotice}</span>
          </div>
        )}

        {/* Profile Summary */}
        <div className="p-4 rounded-2xl bg-[#050505]/80 dark:bg-[#050505]/80 light:bg-[#FFFFFF] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#74747B] via-[#B8A7FF] to-[#9180FF] flex items-center justify-center text-lg font-bold text-black uppercase shadow-lg">
              {userInitial}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-tight">
                {displayName}
              </h3>
              <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] flex items-center gap-1.5 mt-0.5">
                <Mail className="w-4 h-4" />
                {email}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-sm">
            <div className="space-y-0.5">
              <span className="text-xs uppercase tracking-wider text-[#A7A7AD]">Auth Method</span>
              <div className="flex items-center gap-1.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                <ShieldCheck className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#65A30D]" />
                <span className="capitalize">{provider.replace(/_/g, ' ')}</span>
              </div>
            </div>

            <div className="space-y-0.5">
              <span className="text-xs uppercase tracking-wider text-[#A7A7AD]">Member Since</span>
              <div className="flex items-center gap-1.5 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                <Calendar className="w-4 h-4 text-[#A7A7AD]" />
                <span>{createdDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Encrypted Personal Details (Decrypted on Load, Re-Encrypted on Save) */}
        <div className="p-4 rounded-2xl bg-[#050505]/80 dark:bg-[#050505]/80 light:bg-[#FFFFFF] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B8A7FF]">
            <Lock className="w-3.5 h-3.5" />
            <span>Encrypted Personal Vault (AES-256-GCM)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="settings-field-1" className="text-xs text-[#A7A7AD] block">Phone Number</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-[#74747B] absolute left-3 top-3" />
                <input
                  id="settings-field-1"
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="settings-field-2" className="text-xs text-[#A7A7AD] block">Country / Region</label>
              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-[#74747B] absolute left-3 top-3" />
                <input
                  id="settings-field-2"
                  type="text"
                  value={country}
                  onChange={e => setCountry(e.target.value)}
                  placeholder="India"
                  className="w-full bg-white/5 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="settings-field-3" className="text-xs text-[#A7A7AD] block">Private Founder Notes / Tax ID Memo</label>
            <input
                  id="settings-field-3"
              type="text"
              value={personalNotes}
              onChange={e => setPersonalNotes(e.target.value)}
              placeholder="Encrypted private founder notes (only decrypted for you)"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]"
            />
          </div>

          <button
            type="button"
            disabled={savingProfile}
            onClick={handleSaveEncryptedProfile}
            className="w-full py-2.5 rounded-xl text-sm font-bold bg-[#B8A7FF] text-[#050505] hover:opacity-90 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {savingProfile ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>ENCRYPT & SAVE PERSONAL VAULT</span>
          </button>
        </div>

        {isDeviceTrusted && (
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white/5 light:bg-[#F7F1E5] border border-white/10 light:border-[#E6D9C4] text-sm">
            <span className="text-[#D1D1D6] light:text-[#304B32]">
              This device is trusted: sign-in skips the email code for up to 30 days.
            </span>
            <button
              type="button"
              onClick={forgetTrustedDevice}
              className="shrink-0 px-3 py-2 rounded-full text-xs font-bold uppercase tracking-wider border border-white/15 light:border-[#E6D9C4] hover:bg-white/10"
            >
              Forget device
            </button>
          </div>
        )}

        {/* Sign Out Action */}
        <button
          onClick={async () => {
            await signOut();
            resetVenture('opening');
            closeAccountSettings();
          }}
          className="w-full py-3 px-4 rounded-xl text-sm font-mono font-medium tracking-wider uppercase bg-white/5 hover:bg-white/10 dark:bg-white/5 dark:hover:bg-white/10 light:bg-[#F7F1E5] light:hover:bg-[#E6D9C4] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] transition-all flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4 text-[#A7A7AD]" />
          SIGN OUT OF THIS DEVICE
        </button>

        {/* Danger Zone */}
        <div className="p-4 rounded-2xl border border-red-500/25 bg-red-500/5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                <Trash2 className="w-4 h-4" />
                Delete Account
              </h4>
              <p className="text-xs text-[#A7A7AD] leading-relaxed">
                Permanently wipe your profile, encrypted vault, and all ventures.
              </p>
            </div>

            {!confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-3.5 py-2 rounded-lg text-sm font-bold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition-colors shrink-0"
              >
                Delete
              </button>
            )}
          </div>

          {confirmDelete && (
            <div className="p-3.5 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#FFF9EE] border border-red-500/40 space-y-3 text-sm">
              <p className="text-red-300 font-medium leading-relaxed">
                Are you sure? This will delete your account and all private business data permanently.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDeleteAccount}
                  className="flex-1 py-2.5 rounded-lg text-sm font-bold bg-red-600 hover:bg-red-700 text-white shadow-md flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {isDeleting ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Yes, Delete Permanently'}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#A7A7AD] hover:text-[#F5F5F5] bg-white/5 border border-white/10 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
