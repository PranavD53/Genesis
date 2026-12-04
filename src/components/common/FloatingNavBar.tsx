import React, { useState } from 'react';
import { useDialog } from '../../hooks/useDialog';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { Home, Menu, X, LogOut, Settings } from 'lucide-react';
import { isSupabaseConfigured } from '../../services/api';
import { ventureDisplayName } from '../../services/ventureName';
import { HeaderActions } from './HeaderActions';

/** Top bar of the landing page, the intake chat and the build screen (the workspace has its own). */
export const FloatingNavBar: React.FC = () => {
  const { currentStage, setStage, venture, resetVenture } = useVenture();
  const { user, openAuthModal, openAccountSettings, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerPanelRef = useDialog<HTMLDivElement>(drawerOpen, () => setDrawerOpen(false), { trapFocus: false });

  const handleSignOut = async () => {
    await signOut();
    resetVenture('opening');
  };

  const isLandingPage = currentStage === 'opening';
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
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const landingLinks = [
    { id: 'workflow', label: 'How Genesis works' },
    { id: 'capabilities', label: 'Intelligence' },
    { id: 'architecture', label: 'Workflow' },
    { id: 'contrast', label: 'About' }
  ];

  return (
    <header className="fixed top-4 sm:top-6 left-0 right-0 z-50 px-4 sm:px-8 flex justify-center print:hidden">
      <div className="w-full max-w-6xl bg-surface/95 backdrop-blur rounded-full pl-4 pr-3 sm:pl-6 sm:pr-4 py-2.5 sm:py-3 shadow-sm shadow-ink/5 border border-ink/10 flex items-center justify-between gap-3 transition-colors duration-300">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setStage('opening')}
            className="flex items-center gap-3 rounded-lg"
            aria-label="Genesis home"
          >
            <span
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-brand text-on-brand font-display text-lg font-semibold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              G
            </span>
            <span className="text-left">
              <span className="font-display font-semibold text-base sm:text-lg text-ink leading-none block">Genesis</span>
              <span className="hidden sm:block whitespace-nowrap text-xs text-muted mt-0.5">Venture intelligence</span>
            </span>
          </button>

          {!isLandingPage && activeVentureName && (
            <div className="hidden lg:flex items-center gap-2 pl-2 min-w-0">
              <span
                className="max-w-[200px] truncate px-3 py-1 rounded-full text-xs bg-canvas text-muted border border-ink/10"
                title={activeVentureName}
              >
                {activeVentureName}
              </span>
              {isSupabaseConfigured() && (
                <span className="hidden xl:inline-flex px-2.5 py-0.5 rounded-full text-xs text-brand bg-brand/10">Private</span>
              )}
            </div>
          )}
        </div>

        {isLandingPage ? (
          <nav aria-label="Sections" className="hidden xl:flex items-center gap-7 whitespace-nowrap">
            {landingLinks.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="text-sm font-medium text-body hover:text-brand transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>
        ) : (
          <span className="hidden lg:inline text-sm font-medium text-muted">{stageLabel}</span>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <HeaderActions isLanding={isLandingPage} />

          {isLandingPage ? (
            <button
              type="button"
              onClick={handleStartVenture}
              className="hidden sm:inline-flex items-center gap-2 ml-1 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap bg-brand text-on-brand hover:bg-brand-hover transition-colors shrink-0"
            >
              Start a venture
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

      {drawerOpen && (
        <div
          ref={drawerPanelRef}
          role="dialog"
          aria-label="Menu"
          tabIndex={-1}
          className={`${drawerOnly} absolute top-full mt-2 right-6 w-72 max-w-[calc(100vw-3rem)] bg-surface rounded-2xl p-4 shadow-lg shadow-ink/10 border border-ink/10 space-y-4 z-50`}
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
                    className="py-2 px-3 rounded-lg text-sm font-semibold text-ink bg-ink/5 hover:bg-ink/10 flex items-center justify-center gap-1.5 transition-colors"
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
                    className="py-2 px-3 rounded-lg text-sm font-semibold text-negative bg-negative/10 hover:bg-negative/15 flex items-center justify-center gap-1.5 transition-colors"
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
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-ink bg-ink/5 hover:bg-ink/10 transition-colors"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openAuthModal('register');
                    setDrawerOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover transition-colors"
                >
                  Create account
                </button>
              </div>
            )}
          </div>

          {isLandingPage ? (
            <nav aria-label="Sections" className="space-y-0.5">
              {landingLinks.map(link => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => {
                    scrollToSection(link.id);
                    setDrawerOpen(false);
                  }}
                  className="block w-full text-left px-3 py-2 text-sm font-medium text-body hover:bg-ink/5 rounded-lg"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          ) : (
            <p className="px-3 text-sm font-medium text-muted">{stageLabel}</p>
          )}

          <div className="pt-3 border-t border-ink/10">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                handleStartVenture();
              }}
              className="flex items-center justify-center w-full py-2.5 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover transition-colors"
            >
              Start a venture
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
