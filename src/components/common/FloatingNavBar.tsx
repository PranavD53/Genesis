import React, { useState, useRef, useEffect } from 'react';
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
  RefreshCw,
  CheckCheck,
  AlertTriangle,
  ExternalLink,
  Mail,
  Briefcase
} from 'lucide-react';
import { isSupabaseConfigured, sendAlertEmailViaBrevo } from '../../services/api';

export const FloatingNavBar: React.FC = () => {
  const {
    currentStage,
    setStage,
    venture,
    businesses,
    switchBusiness,
    notifications,
    unreadNotificationCount,
    isScanningSignals,
    refreshLiveSignals,
    acknowledgeSignal,
    markNotificationRead,
    resetVenture
  } = useVenture();
  const { theme, toggleTheme } = useTheme();
  const { user, openAuthModal, openAccountSettings, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    if (bellOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [bellOpen]);

  const handleSignOut = async () => {
    await signOut();
    setBellOpen(false);
    resetVenture('opening');
  };

  const isLandingPage = currentStage === 'opening';
  const userDisplayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Founder';
  const userInitial = userDisplayName.charAt(0).toUpperCase();

  // Merge notifications + current venture live signals without duplicates
  const alertFeed = [
    ...notifications.map(n => ({
      id: n.id,
      headline: n.headline,
      category: n.category,
      severity: n.severity,
      relevanceImpact: n.relevanceImpact,
      suggestedAction: n.suggestedAction,
      sourceUrl: n.sourceUrl,
      isRead: n.isRead,
      businessName: n.businessName || venture.startupDetails.name,
      timestamp: n.createdAt?.slice(0, 10) || 'Today'
    })),
    ...(venture.signals || [])
      .filter(s => !notifications.some(n => n.headline === s.headline))
      .map(s => ({
        id: s.id,
        headline: s.headline,
        category: s.category,
        severity: s.severity || 'watch',
        relevanceImpact: s.relevanceImpact,
        suggestedAction: s.suggestedAction,
        sourceUrl: s.sourceUrl,
        isRead: Boolean(s.acknowledged),
        businessName: venture.startupDetails.name || 'Active Venture',
        timestamp: s.timestamp
      }))
  ];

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

  const handleEmailDigest = async () => {
    if (!user?.email) return;
    const topAlert = alertFeed[0] || {
      severity: 'watch',
      category: 'Daily Risk Monitor',
      headline: `Live monitoring status for ${venture.startupDetails.name || 'Your Business'}`,
      relevanceImpact: 'Continuous monitoring is watching macro rates, competitors, and regulatory risks.',
      suggestedAction: 'Review live signals inside the Genesis Alerts view.'
    };
    setEmailStatus('Sending...');
    const res = await sendAlertEmailViaBrevo(
      user.email,
      venture.startupDetails.name || 'Your Business',
      topAlert
    );
    setEmailStatus(res.success ? 'Dispatched via Brevo!' : res.error || 'Dispatch notice');
    setTimeout(() => setEmailStatus(null), 4000);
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
              <span className="text-[11px] font-mono font-medium text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] block mt-0.5">
                Venture Intelligence
              </span>
            </div>
          </button>

          {/* Active Venture Badge (Internal Workspace only) */}
          {!isLandingPage && venture.startupDetails.name && (
            <div className="hidden md:flex items-center gap-2 pl-2">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] animate-pulse" />
                <span className="max-w-[130px] truncate">{venture.startupDetails.name}</span>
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
          <nav className="hidden lg:flex items-center gap-8">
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
          <div className="hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#050505]/90 dark:bg-[#050505]/90 light:bg-[#F7F1E5] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] shadow-inner">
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
                aria-label="Notifications"
              >
                <Bell className={`w-4 h-4 ${unreadNotificationCount > 0 ? 'text-[#B8A7FF]' : ''}`} />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-mono font-bold flex items-center justify-center shadow-lg">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-3 w-[90vw] sm:w-[420px] max-h-[75vh] flex flex-col rounded-3xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 dark:border-white/15 light:border-[#E6D9C4] shadow-2xl overflow-hidden font-mono text-left z-50 animate-in fade-in slide-in-from-top-2">
                  {/* Popover Header */}
                  <div className="p-4 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] bg-[#050505]/70 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#B8A7FF]" />
                        <span>Live Business Risk Alerts</span>
                      </h3>
                      <p className="text-xs text-[#A7A7AD] mt-0.5">
                        Daily news & macro threats monitored live
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isScanningSignals}
                        onClick={() =>
                          refreshLiveSignals([
                            'Harmful Risk Factors',
                            'Daily News',
                            'Competitors',
                            'Macro & Loans'
                          ])
                        }
                        className="p-2 rounded-xl bg-[#B8A7FF]/20 hover:bg-[#B8A7FF]/30 text-[#B8A7FF] transition-colors disabled:opacity-50"
                        title="Scan Live Daily News Now"
                      >
                        <RefreshCw className={`w-4 h-4 ${isScanningSignals ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => markNotificationRead()}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#A7A7AD] hover:text-[#F5F5F5] transition-colors"
                        title="Mark All Read"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Alert Items List */}
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                    {alertFeed.length === 0 ? (
                      <div className="p-6 text-center space-y-2">
                        <AlertTriangle className="w-6 h-6 text-[#A7A7AD] mx-auto" />
                        <p className="text-sm text-[#A7A7AD]">
                          No risk alerts captured yet for this session.
                        </p>
                        <button
                          type="button"
                          disabled={isScanningSignals}
                          onClick={() => refreshLiveSignals()}
                          className="px-4 py-2 rounded-full text-xs font-bold bg-[#B8A7FF] text-[#050505]"
                        >
                          {isScanningSignals ? 'Scanning Daily News…' : 'Scan Today’s Risks'}
                        </button>
                      </div>
                    ) : (
                      alertFeed.map(item => (
                        <div
                          key={item.id}
                          onClick={() => {
                            acknowledgeSignal(item.id);
                            markNotificationRead(item.id);
                          }}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                            item.isRead
                              ? 'bg-white/[0.02] border-white/10 opacity-75'
                              : item.severity === 'critical'
                              ? 'bg-red-500/10 border-red-500/35'
                              : 'bg-[#B8A7FF]/10 border-[#B8A7FF]/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold uppercase ${
                                item.severity === 'critical'
                                  ? 'bg-red-500/20 text-red-300'
                                  : item.severity === 'opportunity'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {item.severity === 'critical' ? 'HARMFUL RISK' : item.category}
                            </span>
                            <span className="text-[#A7A7AD]">{item.timestamp}</span>
                          </div>

                          <h4 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] leading-snug">
                            {item.headline}
                          </h4>

                          <p className="text-xs text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] leading-relaxed">
                            <strong className="text-red-300">Impact:</strong> {item.relevanceImpact}
                          </p>

                          <p className="text-xs text-emerald-300 light:text-emerald-700 leading-relaxed">
                            <strong>Action:</strong> {item.suggestedAction}
                          </p>

                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="text-[#A7A7AD] truncate max-w-[180px]">
                              {item.businessName}
                            </span>
                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={e => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[#B8A7FF] hover:underline"
                              >
                                <span>Live Source</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Popover Footer */}
                  <div className="p-3 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4] bg-[#050505]/70 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBellOpen(false);
                        setStage('strategy');
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#B8A7FF] text-[#050505] hover:opacity-90"
                    >
                      Open Alert Feed →
                    </button>

                    {user?.email && (
                      <button
                        type="button"
                        onClick={handleEmailDigest}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-[#F5F5F5] border border-white/10"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#B8A7FF]" />
                        <span>{emailStatus || 'Email via Brevo'}</span>
                      </button>
                    )}
                  </div>
                </div>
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
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-white/20 dark:border-white/20 light:border-[#E6D9C4]">
              {isLandingPage && businesses.length > 0 && (
                <button
                  onClick={() => {
                    const first = businesses[0];
                    switchBusiness((first as any).id || first.startupDetails.name || 'default', 'dna');
                  }}
                  className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#B8A7FF]/15 text-[#B8A7FF] border border-[#B8A7FF]/30 hover:bg-[#B8A7FF]/25 transition-all"
                  title="Resume Saved Businesses"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>My Businesses ({businesses.length})</span>
                </button>
              )}

              <button
                onClick={openAccountSettings}
                className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 dark:bg-white/10 dark:hover:bg-white/20 light:bg-[#F7F1E5] light:hover:bg-[#E6D9C4] border border-white/20 dark:border-white/20 light:border-[#E6D9C4] transition-all group shadow-sm"
                title="Account Settings & Encrypted Vault"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#B8A7FF] via-[#A792FF] to-[#9180FF] flex items-center justify-center text-xs font-bold text-black uppercase shrink-0 shadow">
                  {userInitial}
                </div>
                <span className="max-w-[120px] truncate text-sm font-semibold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B]">
                  {userDisplayName}
                </span>
                <Settings className="w-4 h-4 text-[#A7A7AD] group-hover:rotate-45 transition-transform" />
              </button>

              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold text-red-400 hover:text-red-300 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 transition-all shadow-sm"
                title="Sign Out of Account"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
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
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-mono font-bold tracking-wider uppercase bg-gradient-to-r from-[#B8A7FF] via-[#A792FF] to-[#8C76FF] dark:from-[#B8A7FF] dark:to-[#8C76FF] light:from-[#D6AA35] light:to-[#B58A18] text-[#050505] dark:text-[#050505] light:text-[#1C3B2B] shadow-xl hover:scale-105 active:scale-95 transition-all shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              START VENTURE
            </button>
          ) : (
            <button
              onClick={() => setStage('opening')}
              className="p-2 rounded-full text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-[#E6D9C4] transition-colors"
              title="Exit to Landing Page"
            >
              <Home className="w-4 h-4" />
            </button>
          )}

          {/* Drawer for Mobile */}
          <button
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="lg:hidden p-2 rounded-full text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden absolute top-18 right-6 w-72 bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] rounded-3xl p-5 shadow-2xl border border-white/15 dark:border-white/15 light:border-[#E6D9C4] space-y-4 z-50 animate-in fade-in slide-in-from-top-4">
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
