import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { transitions } from '../../design-system/tokens';
import { Bell, Briefcase, ChevronDown, LogOut, Moon, Settings, Sun } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';
import { useVenture } from '../../context/VentureContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { NotificationsPopover } from './NotificationsPopover';

interface HeaderActionsProps {
  /** On the landing page the account menu also leads back into the founder's ventures. */
  isLanding?: boolean;
  /** Show the account button on phones too (the landing nav has its own drawer for that). */
  accountOnMobile?: boolean;
}

/** Notifications, the theme switch and the account menu: the right-hand end of both top bars. */
export const HeaderActions: React.FC<HeaderActionsProps> = ({ isLanding = false, accountOnMobile = false }) => {
  const { setStage, businesses, switchBusiness, unreadNotificationCount, resetVenture } = useVenture();
  const { theme, toggleTheme } = useTheme();
  const { user, openAuthModal, openAccountSettings, signOut } = useAuth();
  const [bellOpen, setBellOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  // Escape closes the popovers and focus goes back to the button that opened them.
  const bellPanelRef = useDialog<HTMLDivElement>(bellOpen, () => setBellOpen(false), { trapFocus: false });
  const accountPanelRef = useDialog<HTMLDivElement>(accountOpen, () => setAccountOpen(false), { trapFocus: false });

  useEffect(() => {
    if (!bellOpen && !accountOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (bellRef.current && !bellRef.current.contains(target)) setBellOpen(false);
      if (accountRef.current && !accountRef.current.contains(target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [bellOpen, accountOpen]);

  const handleSignOut = async () => {
    await signOut();
    setAccountOpen(false);
    resetVenture('opening');
  };

  const userDisplayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Founder';
  const iconButton = 'relative p-2 rounded-lg text-muted hover:text-ink hover:bg-ink/5 transition-colors';
  const menuItem =
    'flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-body hover:bg-ink/5 transition-colors';

  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      {(user || !isLanding) && (
        <div className="relative" ref={bellRef}>
          <button
            type="button"
            onClick={() => setBellOpen(prev => !prev)}
            className={iconButton}
            title="Business risk alerts"
            aria-label={unreadNotificationCount > 0 ? `Notifications, ${unreadNotificationCount} unread` : 'Notifications'}
            aria-expanded={bellOpen}
            aria-haspopup="dialog"
          >
            <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-negative text-on-brand text-[11px] font-bold flex items-center justify-center">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>
          <AnimatePresence>
            {bellOpen && (
              <NotificationsPopover
                panelRef={bellPanelRef}
                onOpenFeed={() => {
                  setBellOpen(false);
                  setStage('strategy');
                }}
              />
            )}
          </AnimatePresence>
        </div>
      )}

      <button
        type="button"
        onClick={toggleTheme}
        className={iconButton}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
      >
        {theme === 'dark' ? (
          <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
        ) : (
          <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
        )}
      </button>

      {user ? (
        <div ref={accountRef} className={`relative ${accountOnMobile ? 'block' : 'hidden sm:block'} pl-2 ml-1 border-l border-ink/10`}>
          <button
            type="button"
            onClick={() => setAccountOpen(open => !open)}
            aria-expanded={accountOpen}
            aria-haspopup="dialog"
            className="flex items-center gap-2 p-1 md:pr-2 rounded-full hover:bg-ink/5 transition-colors"
            title="Account"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-sm font-semibold text-on-brand shrink-0"
            >
              {userDisplayName.charAt(0).toUpperCase()}
            </span>
            <span className="hidden md:inline max-w-[120px] truncate text-sm font-medium text-ink">{userDisplayName}</span>
            <ChevronDown
              className={`hidden md:block w-4 h-4 text-muted transition-transform ${accountOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence>
          {accountOpen && (
            <motion.div
              ref={accountPanelRef}
              role="dialog"
              aria-label="Account"
              tabIndex={-1}
              {...transitions.popover}
              className="absolute right-0 top-full mt-2 z-50 w-64 origin-top-right rounded-xl bg-surface border border-ink/10 shadow-xl shadow-ink/10 p-1.5"
            >
              <div className="px-3 py-2.5 mb-1 border-b border-ink/10">
                <p className="text-sm font-semibold text-ink truncate">{userDisplayName}</p>
                <p className="text-xs text-muted truncate">{user.email}</p>
              </div>
              {isLanding && businesses.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const first = businesses[0];
                    setAccountOpen(false);
                    switchBusiness((first as any).id || first.startupDetails.name || 'default', 'library');
                  }}
                  className={menuItem}
                >
                  <Briefcase className="w-4 h-4 text-muted" aria-hidden="true" />
                  My ventures ({businesses.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  openAccountSettings();
                }}
                className={menuItem}
              >
                <Settings className="w-4 h-4 text-muted" aria-hidden="true" />
                Account settings
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className={`${menuItem} text-negative hover:bg-negative/10`}
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign out
              </button>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      ) : (
        <div className={`${accountOnMobile ? 'flex' : 'hidden sm:flex'} items-center gap-1.5 pl-2 ml-1 border-l border-ink/10`}>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-ink hover:bg-ink/5 transition-colors"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className={`${accountOnMobile ? 'hidden sm:inline-flex' : 'inline-flex'} px-3.5 py-2 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover transition-colors`}
          >
            Create account
          </button>
        </div>
      )}
    </div>
  );
};
