import React, { useState, useRef, useEffect } from 'react';
import { useDialog } from '../../hooks/useDialog';
import { useVenture } from '../../context/VentureContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { VentureEvolutionStage } from '../../types/venture';
import {
  Sun,
  Moon,
  Sparkles,
  Home,
  Menu,
  X,
  LogOut,
  Settings,
  Bell,
  Briefcase,
  ChevronDown
} from 'lucide-react';
import { isSupabaseConfigured } from '../../services/api';
import { ventureDisplayName } from '../../services/ventureName';
import { NotificationsPopover } from './NotificationsPopover';

export const FloatingNavBar: React.FC = () => {
  const {
    currentStage,
    setStage,
    venture,
    businesses,
    switchBusiness,
    unreadNotificationCount,
    resetVenture
  } = useVenture();
  const { theme, toggleTheme } = useTheme();
  const { user, openAuthModal, openAccountSettings, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  // Escape closes the popovers and focus goes back to the button that opened them.
  const bellPanelRef = useDialog<HTMLDivElement>(bellOpen, () => setBellOpen(false), { trapFocus: false });
  const accountPanelRef = useDialog<HTMLDivElement>(accountOpen, () => setAccountOpen(false), { trapFocus: false });
  const drawerPanelRef = useDialog<HTMLDivElement>(drawerOpen, () => setDrawerOpen(false), { trapFocus: false });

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
    setBellOpen(false);
    setAccountOpen(false);
    resetVenture('opening');
  };

  const isLandingPage = currentStage === 'opening';
  const activeVentureName = ventureDisplayName(venture.startupDetails, '');
  const userDisplayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Founder';
  const userInitial = userDisplayName.charAt(0).toUpperCase();
  // The landing links need more room than the workspace's stage label, so they collapse into the menu sooner.
  const drawerOnly = isLandingPage ? 'xl:hidden' : 'lg:hidden';

  const getStageLabel = (stage: VentureEvolutionStage) => {
    switch (stage) {
      case 'input-1':
        return 'Conversational Intake';
      case 'dna':
        return 'Blueprint & Validation';
      case 'market':
        return 'Market & Locations';
      case 'competitor':
        return 'Peers & Competition';
      case 'business':
        return 'Model & Marketing';
      case 'financial':
        return 'Cash Forecast & Loans';
      case 'decisions':
        return '11-Risk Survey';
      case 'resources':
        return 'Resources & Launch Kit';
      case 'operate':
        return 'Operating OS & Experts';
      case 'roadmap':
        return '90-Day Brief & Print';
      case 'strategy':
        return 'Live Daily Risk Alerts';
      default:
        return 'Venture Operating System';
    }
  };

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

  return (
    <header className="fixed top-4 sm:top-6 left-0 right-0 z-50 px-4 sm:px-8 flex justify-center print:hidden">
      <div className="w-full max-w-6xl bg-[#0B0B0D]/95 dark:bg-[#0B0B0D]/95 light:bg-[#FFFDF7]/95 backdrop-blur-2xl rounded-full px-5 sm:px-7 py-3 sm:py-3.5 shadow-[0_16px_50px_rgba(0,0,0,0.65)] border border-white/20 dark:border-white/20 light:border-[#D6AA35]/40 flex items-center justify-between transition-all duration-300 ring-1 ring-white/10">
        {/* Brand Identity */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setStage('opening')}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-[#74747B] via-[#B8A7FF] to-[#9180FF] dark:from-[#74747B] dark:to-[#B8A7FF] light:from-[#304B32] light:to-[#D6AA35] p-[2.5px] shadow-lg group-hover:scale-105 transition-transform shrink-0">
              <div className="w-full h-full bg-[#050505] dark:bg-[#050505] light:bg-[#FFF9EE] rounded-full flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] animate-pulse" />
              </div>
            </div>
            <div className="text-left">
              <span className="font-bold text-sm sm:text-base text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] tracking-tight leading-none block">
                GENESIS
              </span>
              <span className="hidden sm:block whitespace-nowrap text-[11px] font-mono font-medium text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] mt-0.5">
                Venture Intelligence
              </span>
            </div>
          </button>

          {/* Active Venture Badge (Internal Workspace only) */}
          {!isLandingPage && activeVentureName && (
            <div className="hidden lg:flex items-center gap-2 pl-2">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] animate-pulse" />
                <span className="max-w-[160px] truncate" title={activeVentureName}>{activeVentureName}</span>
              </div>
              {isSupabaseConfigured() && (
                <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono text-[#65A30D] bg-[#65A30D]/10 border border-[#65A30D]/20">
                  Private
                </span>
              )}
            </div>
          )}
        </div>

        {/* PUBLIC LANDING PAGE NAVIGATION */}
        {isLandingPage ? (
          <nav className="hidden xl:flex items-center gap-7 whitespace-nowrap">
            <button
              onClick={() => scrollToSection('workflow')}
              className="text-sm font-semibold text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#2A4330] hover:text-[#B8A7FF] dark:hover:text-[#B8A7FF] light:hover:text-[#8C6D15] transition-colors"
            >
              How Genesis Works
            </button>
            <button
              onClick={() => scrollToSection('capabilities')}
              className="text-sm font-semibold text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#2A4330] hover:text-[#B8A7FF] dark:hover:text-[#B8A7FF] light:hover:text-[#8C6D15] transition-colors"
            >
              Intelligence
            </button>
            <button
              onClick={() => scrollToSection('architecture')}
              className="text-sm font-semibold text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#2A4330] hover:text-[#B8A7FF] dark:hover:text-[#B8A7FF] light:hover:text-[#8C6D15] transition-colors"
            >
              Workflow
            </button>
            <button
              onClick={() => scrollToSection('contrast')}
              className="text-sm font-semibold text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#2A4330] hover:text-[#B8A7FF] dark:hover:text-[#B8A7FF] light:hover:text-[#8C6D15] transition-colors"
            >
              About
            </button>
          </nav>
        ) : (
          <div className="hidden lg:flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#050505]/90 dark:bg-[#050505]/90 light:bg-[#F7F1E5] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] shadow-inner">
            <span className="text-xs font-mono font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] tracking-wider uppercase">
              {getStageLabel(currentStage)}
            </span>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* NOTIFICATION BELL ICON WITH LIVE RISK ALERTS POPOVER */}
          {(user || !isLandingPage) && (
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setBellOpen(prev => !prev)}
                className="relative p-2.5 rounded-full bg-white/5 hover:bg-white/15 dark:bg-white/5 dark:hover:bg-white/15 light:bg-[#F7F1E5] light:hover:bg-[#E6D9C4] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] transition-all"
                title="Daily Business Risk Notifications"
                aria-label={unreadNotificationCount > 0 ? `Notifications, ${unreadNotificationCount} unread` : 'Notifications'}
                aria-expanded={bellOpen}
                aria-haspopup="dialog"
              >
                <Bell className={`w-4 h-4 ${unreadNotificationCount > 0 ? 'text-[#B8A7FF]' : ''}`} />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-mono font-bold flex items-center justify-center shadow-lg">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <NotificationsPopover
                  panelRef={bellPanelRef}
                  onOpenFeed={() => {
                    setBellOpen(false);
                    setStage('strategy');
                  }}
                />
              )}
            </div>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-[#E6D9C4] transition-colors"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#B8A7FF]" /> : <Moon className="w-4 h-4 text-[#304B32]" />}
          </button>

          {/* Authentication State & Actions (Desktop) */}
          {user ? (
            <div ref={accountRef} className="relative hidden sm:block pl-3 border-l border-white/20 dark:border-white/20 light:border-[#E6D9C4]">
              <button
                type="button"
                onClick={() => setAccountOpen(open => !open)}
                aria-expanded={accountOpen}
                aria-haspopup="dialog"
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 dark:bg-white/10 dark:hover:bg-white/20 light:bg-[#F7F1E5] light:hover:bg-[#E6D9C4] border border-white/20 dark:border-white/20 light:border-[#E6D9C4] transition-all shadow-sm"
                title="Account"
              >
                <span aria-hidden="true" className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#B8A7FF] via-[#A792FF] to-[#9180FF] flex items-center justify-center text-xs font-bold text-black uppercase shrink-0 shadow">
                  {userInitial}
                </span>
                <span className="hidden md:inline max-w-[120px] truncate text-sm font-semibold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B]">
                  {userDisplayName}
                </span>
                <ChevronDown className={`w-4 h-4 text-[#A7A7AD] transition-transform ${accountOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>

              {accountOpen && (
                <div
                  ref={accountPanelRef}
                  role="dialog"
                  aria-label="Account"
                  tabIndex={-1}
                  className="absolute right-0 top-full mt-3 z-50 w-64 rounded-2xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] shadow-2xl p-2"
                >
                  <div className="px-3 py-2.5 mb-1 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                    <p className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] truncate">{userDisplayName}</p>
                    <p className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] truncate">{user.email}</p>
                  </div>
                  {isLandingPage && businesses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const first = businesses[0];
                        setAccountOpen(false);
                        switchBusiness((first as any).id || first.startupDetails.name || 'default', 'dna');
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-[#F7F1E5] transition-colors"
                    >
                      <Briefcase className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]" aria-hidden="true" />
                      My businesses ({businesses.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      openAccountSettings();
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-[#F7F1E5] transition-colors"
                  >
                    <Settings className="w-4 h-4 text-[#A7A7AD]" aria-hidden="true" />
                    Account settings
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-400 light:text-red-600 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-white/20 dark:border-white/20 light:border-[#E6D9C4]">
              <button
                onClick={() => openAuthModal('signin')}
                className="px-4 py-2 rounded-full text-sm sm:text-base font-bold text-white dark:text-white light:text-[#1C3B2B] hover:text-[#B8A7FF] hover:bg-white/10 transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="px-5 py-2 rounded-full text-sm sm:text-base font-bold bg-[#B8A7FF] text-[#050505] hover:bg-[#c9bcff] shadow-lg shadow-[#B8A7FF]/25 border border-[#B8A7FF]/60 hover:scale-105 active:scale-95 transition-all"
              >
                Register
              </button>
            </div>
          )}

          {/* Primary Action Button */}
          {isLandingPage ? (
            <button
              onClick={handleStartVenture}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-mono font-bold tracking-wider uppercase whitespace-nowrap bg-gradient-to-r from-[#B8A7FF] via-[#A792FF] to-[#8C76FF] dark:from-[#B8A7FF] dark:to-[#8C76FF] light:from-[#D6AA35] light:to-[#B58A18] text-[#050505] dark:text-[#050505] light:text-[#1C3B2B] shadow-xl hover:scale-105 active:scale-95 transition-all shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              START VENTURE
            </button>
          ) : (
            <button
              onClick={() => setStage('opening')}
              className="p-2 rounded-full text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-[#E6D9C4] transition-colors"
              title="Exit to Landing Page"
              aria-label="Exit to landing page"
            >
              <Home className="w-4 h-4" />
            </button>
          )}

          {/* Drawer for Mobile */}
          <button
            type="button"
            onClick={() => setDrawerOpen(!drawerOpen)}
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={drawerOpen}
            className={`${drawerOnly} p-2 rounded-full text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]`}
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div ref={drawerPanelRef} role="dialog" aria-label="Menu" tabIndex={-1} className={`${drawerOnly} absolute top-full mt-2 right-6 w-72 max-w-[calc(100vw-3rem)] bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] rounded-3xl p-5 shadow-2xl border border-white/15 dark:border-white/15 light:border-[#E6D9C4] space-y-4 z-50`}>
          <div className="pb-3 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#B8A7FF] to-[#9180FF] flex items-center justify-center text-xs font-bold text-black uppercase shrink-0">
                    {userInitial}
                  </div>
                  <div className="truncate">
                    <p className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] truncate">{userDisplayName}</p>
                    <p className="text-xs text-[#A7A7AD] truncate">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => {
                      setDrawerOpen(false);
                      openAccountSettings();
                    }}
                    className="py-2.5 px-3 rounded-xl text-sm font-bold text-center text-[#F5F5F5] bg-white/10 border border-white/15 flex items-center justify-center gap-1.5 hover:bg-white/15 transition-all"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                  <button
                    onClick={async () => {
                      setDrawerOpen(false);
                      await handleSignOut();
                    }}
                    className="py-2.5 px-3 rounded-xl text-sm font-bold text-center text-red-400 bg-red-500/15 border border-red-500/30 flex items-center justify-center gap-1.5 hover:bg-red-500/25 transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { openAuthModal('signin'); setDrawerOpen(false); }}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-center text-white dark:text-white light:text-[#304B32] bg-white/10 dark:bg-white/10 light:bg-[#F7F1E5] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] hover:bg-white/15 transition-all"
                >
                  Sign In
                </button>
                <button
                  onClick={() => { openAuthModal('register'); setDrawerOpen(false); }}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-center bg-[#B8A7FF] text-[#050505] shadow-md border border-[#B8A7FF] hover:bg-[#c9bcff] transition-all"
                >
                  Register
                </button>
              </div>
            )}
          </div>

          <div className="text-xs font-mono uppercase tracking-widest text-[#74747B] px-1">Navigation</div>

          {isLandingPage ? (
            <div className="space-y-1">
              <button onClick={() => { scrollToSection('workflow'); setDrawerOpen(false); }} className="block w-full text-left px-3 py-2 text-sm font-medium text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] hover:bg-white/5 rounded-lg">How Genesis Works</button>
              <button onClick={() => { scrollToSection('capabilities'); setDrawerOpen(false); }} className="block w-full text-left px-3 py-2 text-sm font-medium text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] hover:bg-white/5 rounded-lg">Intelligence</button>
              <button onClick={() => { scrollToSection('architecture'); setDrawerOpen(false); }} className="block w-full text-left px-3 py-2 text-sm font-medium text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] hover:bg-white/5 rounded-lg">Workflow</button>
              <button onClick={() => { scrollToSection('contrast'); setDrawerOpen(false); }} className="block w-full text-left px-3 py-2 text-sm font-medium text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] hover:bg-white/5 rounded-lg">About</button>
            </div>
          ) : (
            <div className="px-3 py-2 text-sm font-mono font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              {getStageLabel(currentStage)}
            </div>
          )}

          <div className="pt-2 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
            <button
              onClick={() => {
                setDrawerOpen(false);
                handleStartVenture();
              }}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-sm font-mono font-bold tracking-wider uppercase bg-[#B8A7FF] text-[#050505]"
            >
              <Sparkles className="w-4 h-4" />
              Start Your Venture
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
