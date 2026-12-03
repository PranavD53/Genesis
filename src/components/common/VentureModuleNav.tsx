import React, { useEffect, useRef, useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { VentureSaveStatus, subscribeVentureSaveStatus } from '../../services/dataService';
import { useDialog } from '../../hooks/useDialog';
import { ventureDisplayName } from '../../services/ventureName';
import { VentureEvolutionStage } from '../../types/venture';
import {
  Compass,
  TrendingUp,
  Network,
  Layers,
  DollarSign,
  ShieldAlert,
  FolderCheck,
  LayoutDashboard,
  Bell,
  FileText,
  Zap,
  Briefcase,
  Plus,
  Cloud,
  HardDrive,
  AlertTriangle,
  Loader2,
  History
} from 'lucide-react';

/** Lists earlier versions of the venture (taken before each AI refinement) and restores one. */
const VersionHistoryMenu: React.FC = () => {
  const { versionHistory, restoreVersion } = useVenture();
  const [open, setOpen] = useState(false);
  const panelRef = useDialog<HTMLDivElement>(open, () => setOpen(false), { trapFocus: false });
  if (versionHistory.length === 0) return null;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border bg-white/5 text-[#D1D1D6] light:text-[#304B32] border-white/10 light:border-[#E6D9C4] hover:bg-white/10"
      >
        <History className="w-3.5 h-3.5" aria-hidden="true" />
        History ({versionHistory.length})
      </button>
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Version history"
          tabIndex={-1}
          className="absolute right-0 mt-2 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 light:border-[#E6D9C4] shadow-2xl p-2 font-mono"
        >
          <p className="px-2 py-1.5 text-xs text-[#A7A7AD]">Saved before each AI refinement, this session only.</p>
          <ul>
            {versionHistory.map((v, i) => (
              <li key={v.savedAt + i} className="flex items-center justify-between gap-2 px-2 py-2 rounded-xl hover:bg-white/5">
                <span className="text-xs text-[#F5F5F5] light:text-[#304B32]">
                  {v.label}
                  <span className="block text-[#74747B]">{new Date(v.savedAt).toLocaleTimeString()}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    restoreVersion(i);
                    setOpen(false);
                  }}
                  className="shrink-0 px-2.5 py-1.5 rounded-full text-xs font-bold bg-[#B8A7FF] text-[#050505]"
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/** Tells the founder where their venture is actually stored right now. */
const SaveStatusBadge: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const [status, setStatus] = useState<VentureSaveStatus>('idle');
  useEffect(() => subscribeVentureSaveStatus(setStatus), []);

  const base = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border shrink-0';
  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal('signin')}
        className={`${base} bg-amber-500/10 text-amber-300 light:text-amber-700 border-amber-500/30 hover:bg-amber-500/20`}
      >
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        Not saved · Sign in to keep it
      </button>
    );
  }
  if (status === 'saving') {
    return (
      <span role="status" className={`${base} bg-white/5 text-[#A7A7AD] border-white/10`}>
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        Saving…
      </span>
    );
  }
  if (status === 'local') {
    return (
      <span
        role="status"
        title="Cloud storage isn't reachable right now. Your venture is kept in this browser and will sync when it is."
        className={`${base} bg-amber-500/10 text-amber-300 light:text-amber-700 border-amber-500/30`}
      >
        <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
        Saved on this device only
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span role="status" className={`${base} bg-red-500/10 text-red-300 light:text-red-700 border-red-500/30`}>
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        Last save failed · will retry on your next change
      </span>
    );
  }
  if (status === 'cloud') {
    return (
      <span role="status" className={`${base} bg-emerald-500/10 text-emerald-300 light:text-emerald-700 border-emerald-500/30`}>
        <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
        Saved
      </span>
    );
  }
  return null;
};

const MODULES: Array<{
  stage: VentureEvolutionStage;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { stage: 'dna', label: '1. Blueprint & Validation', icon: Compass },
  { stage: 'market', label: '2. Market & Locations', icon: TrendingUp },
  { stage: 'competitor', label: '3. Peers & Competition', icon: Network },
  { stage: 'business', label: '4. Model & Marketing', icon: Layers },
  { stage: 'financial', label: '5. Cash Forecast & Loans', icon: DollarSign },
  { stage: 'decisions', label: '6. 11-Risk Survey', icon: ShieldAlert },
  { stage: 'resources', label: '7. Resources & Launch Kit', icon: FolderCheck },
  { stage: 'operate', label: '8. Operating OS & Experts', icon: LayoutDashboard },
  { stage: 'strategy', label: 'Live Daily Alerts', icon: Bell },
  { stage: 'roadmap', label: '90-Day Brief & Print', icon: FileText }
];

export const VentureModuleNav: React.FC = () => {
  const {
    currentStage,
    setStage,
    venture,
    businesses,
    activeBusinessId,
    switchBusiness,
    createNewBusiness
  } = useVenture();

  const isOsStage =
    currentStage !== 'opening' && currentStage !== 'input-1' && currentStage !== 'trans-dna';

  // On narrow screens the module row scrolls sideways: keep the current module in view.
  const modulesRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = modulesRef.current;
    const active = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && active) row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [currentStage]);

  if (!isOsStage) return null;

  const nudge = venture.derivedInsights?.nextHighestImpactAction;

  return (
    <div className="w-full pt-28 pb-2 px-4 sm:px-6 print:hidden relative z-30">
      <div className="max-w-6xl mx-auto space-y-3">
        {/* Multi-Business Workspace Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl bg-[#0B0B0D]/85 dark:bg-[#0B0B0D]/85 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] font-mono">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <Briefcase className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#A7A7AD] shrink-0">
              My Businesses ({businesses.length || 1}):
            </span>
            {businesses.length > 0 ? (
              businesses.map(b => {
                const bid = (b as any).id || b.startupDetails.name || 'default';
                const isActive = bid === activeBusinessId;
                return (
                  <button
                    key={bid}
                    type="button"
                    onClick={() => switchBusiness(bid, currentStage)}
                    aria-pressed={isActive}
                    title={ventureDisplayName(b.startupDetails)}
                    className={`max-w-[16rem] truncate px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
                      isActive
                        ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] border-transparent'
                        : 'bg-white/5 text-[#D1D1D6] light:text-[#304B32] border-white/10 hover:border-[#B8A7FF]/40'
                    }`}
                  >
                    {ventureDisplayName(b.startupDetails)}
                  </button>
                );
              })
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#B8A7FF]/20 text-[#F5F5F5] light:text-[#304B32]">
                {ventureDisplayName(venture.startupDetails, 'Active Venture')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
          <VersionHistoryMenu />
          <SaveStatusBadge />
          <button
            type="button"
            onClick={createNewBusiness}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 light:text-emerald-700 border border-emerald-500/30 transition-all shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Start Another Business</span>
          </button>
          </div>
        </div>

        {/* Progress-based Nudge Banner */}
        {nudge && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-2xl bg-[#B8A7FF]/12 dark:bg-[#B8A7FF]/12 light:bg-[#FFF9EE] border border-[#B8A7FF]/35 dark:border-[#B8A7FF]/35 light:border-[#D6AA35]/50 font-mono text-sm">
            <div className="flex items-start sm:items-center gap-2.5">
              <Zap className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] mr-2">
                  NEXT HIGHEST-IMPACT ACTION:
                </span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] font-medium">
                  {nudge}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStage('operate')}
              className="self-start sm:self-auto px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] shrink-0 hover:scale-105 transition-transform"
            >
              Open OS Dashboard →
            </button>
          </div>
        )}

        {/* Horizontal Scrollable OS Module Switcher */}
        <nav ref={modulesRef} aria-label="Venture modules" className="relative flex lg:flex-wrap items-center gap-2 overflow-x-auto lg:overflow-visible scrollbar-none pb-1">
          {MODULES.map(mod => {
            const Icon = mod.icon;
            const active = currentStage === mod.stage;
            return (
              <button
                key={mod.stage}
                type="button"
                onClick={() => setStage(mod.stage)}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono font-bold transition-all border ${
                  active
                    ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] border-transparent shadow-lg'
                    : 'bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] border-white/10 dark:border-white/10 light:border-[#E6D9C4] hover:border-[#B8A7FF]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {mod.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
