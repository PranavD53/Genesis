import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useDialog } from '../../hooks/useDialog';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { Home, Menu, X, LogOut, Settings } from 'lucide-react';
import { isSupabaseConfigured } from '../../services/api';
import { ventureDisplayName } from '../../services/ventureName';
import { HeaderActions } from './HeaderActions';
import { GenesisLogo } from './GenesisMark';
import { motion as motionTokens } from '../../design-system/tokens';

export const LANDING_LINKS = [
  { id: 'how', label: 'How it works' },
  { id: 'plan', label: 'The plan' },
  { id: 'nova', label: 'Nova' },
  { id: 'faq', label: 'FAQ' }
];

// Native scrolling: the landing page no longer loads a smooth-scroll library.
const scrollToLandingSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/** Top bar of the landing page, the intake chat and the build screen (the workspace has its own). */
export const FloatingNavBar: React.FC = () => {
  const { currentStage, setStage, venture, resetVenture } = useVenture();
  const { user, openAuthModal, openAccountSettings, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerPanelRef = useDialog<HTMLDivElement>(drawerOpen, () => setDrawerOpen(false), { trapFocus: false });

  const isLandingPage = currentStage === 'opening';

  const handleSignOut = async () => {
    await signOut();
    resetVenture('opening');
  };

  const activeVentureName = ventureDisplayName(venture.startupDetails, '');
  const userDisplayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Founder';
  const stageLabel = currentStage === 'input-1' ? 'Describe your idea' : 'Building your venture';
  // The landing links need more room than the stage label, so they collapse into the menu sooner.
  const drawerOnly = isLandingPage ? 'xl:hidden' : 'lg:hidden';

  const handleStartVenture = () => {
    if (!user) {
      openAuthModal('register', () => {
        resetVenture('input-1');
      });
      return;
    }
    resetVenture('input-1');
  };

  const scrollToSection = (id: string) => {
    if (!isLandingPage) {
      setStage('opening');
      setTimeout(() => scrollToLandingSection(id), 150);
    } else {
      scrollToLandingSection(id);
    }
  };

  return (
    <header className="glass-bar fixed top-0 inset-x-0 z-50 border-b border-ink/10 print:hidden">
      <div className="max-w-[88rem] mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <GenesisLogo drawIn={isLandingPage} onClick={() => setStage('opening')} />

          {!isLandingPage && activeVentureName && (
            <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-ink/10 min-w-0">
              <span className="max-w-[220px] truncate text-sm text-muted" title={activeVentureName}>
                {activeVentureName}
              </span>
              {isSupabaseConfigured() && (
                <span className="hidden xl:inline-flex px-2 py-0.5 rounded-md text-xs text-brand bg-brand/10">Private</span>
              )}
            </div>
          )}
        </div>

        {isLandingPage ? (
          <nav aria-label="Sections" className="hidden xl:flex items-center gap-8 whitespace-nowrap">
            {LANDING_LINKS.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="relative py-1 text-sm text-body hover:text-ink transition-colors after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-px after:bg-accent after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300 after:ease-out"
              >
                {link.label}
              </button>
            ))}
          </nav>
        ) : (
          <span className="hidden lg:inline text-sm text-muted">{stageLabel}</span>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <HeaderActions isLanding={isLandingPage} />

          {isLandingPage ? (
            <button
              type="button"
              onClick={handleStartVenture}
              className="hidden sm:inline-flex items-center ml-1 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap bg-brand text-on-brand hover:bg-brand-hover transition-colors shrink-0"
            >
              Build your venture
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStage('opening')}
              className="p-2 rounded-lg text-muted hover:text-ink hover:bg-ink/5 transition-colors"
              title="Back to the landing page"
              aria-label="Back to the landing page"
            >
              <Home className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(!drawerOpen)}
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={drawerOpen}
            className={`${drawerOnly} p-2 rounded-lg text-muted hover:text-ink hover:bg-ink/5`}
          >
            {drawerOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            ref={drawerPanelRef}
            role="dialog"
            aria-label="Menu"
            tabIndex={-1}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease }}
            className={`${drawerOnly} absolute top-full mt-2 right-4 sm:right-8 w-72 max-w-[calc(100vw-2rem)] bg-surface rounded-xl p-4 shadow-xl shadow-ink/10 border border-ink/10 space-y-4 z-50`}
          >
            <div className="pb-3 border-b border-ink/10">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-sm font-semibold text-on-brand shrink-0">
                      {userDisplayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="truncate">
                      <p className="text-sm font-semibold text-ink truncate">{userDisplayName}</p>
                      <p className="text-xs text-muted truncate">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        openAccountSettings();
                      }}
                      className="py-2 px-3 rounded-lg text-sm font-medium text-ink bg-ink/5 hover:bg-ink/10 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Settings className="w-4 h-4" aria-hidden="true" />
                      Settings
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setDrawerOpen(false);
                        await handleSignOut();
                      }}
                      className="py-2 px-3 rounded-lg text-sm font-medium text-negative bg-negative/10 hover:bg-negative/15 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      openAuthModal('signin');
                      setDrawerOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-ink bg-ink/5 hover:bg-ink/10 transition-colors"
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openAuthModal('register');
                      setDrawerOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-brand text-on-brand hover:bg-brand-hover transition-colors"
                  >
                    Create account
                  </button>
                </div>
              )}
            </div>

            {isLandingPage ? (
              <nav aria-label="Sections" className="space-y-0.5">
                {LANDING_LINKS.map(link => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => {
                      scrollToSection(link.id);
                      setDrawerOpen(false);
                    }}
                    className="block w-full text-left px-3 py-2 text-sm text-body hover:bg-ink/5 rounded-lg"
                  >
                    {link.label}
                  </button>
                ))}
              </nav>
            ) : (
              <p className="px-3 text-sm text-muted">{stageLabel}</p>
            )}

            <div className="pt-3 border-t border-ink/10">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  handleStartVenture();
                }}
                className="flex items-center justify-center w-full py-2.5 rounded-full text-sm font-medium bg-brand text-on-brand hover:bg-brand-hover transition-colors"
              >
                Build your venture
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
