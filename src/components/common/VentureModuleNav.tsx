import React from 'react';
import { useVenture } from '../../context/VentureContext';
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
  Plus
} from 'lucide-react';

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

  if (!isOsStage) return null;

  const nudge = venture.derivedInsights?.nextHighestImpactAction;

  return (
    <div className="w-full pt-24 pb-2 px-4 sm:px-6 print:hidden relative z-30">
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
                    className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
                      isActive
                        ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] border-transparent'
                        : 'bg-white/5 text-[#D1D1D6] light:text-[#304B32] border-white/10 hover:border-[#B8A7FF]/40'
                    }`}
                  >
                    {b.startupDetails.name || 'Untitled Venture'}
                  </button>
                );
              })
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#B8A7FF]/20 text-[#F5F5F5] light:text-[#304B32]">
                {venture.startupDetails.name || 'Active Venture'}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={createNewBusiness}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 light:text-emerald-700 border border-emerald-500/30 transition-all shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Start Another Business</span>
          </button>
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
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          {MODULES.map(mod => {
            const Icon = mod.icon;
            const active = currentStage === mod.stage;
            return (
              <button
                key={mod.stage}
                type="button"
                onClick={() => setStage(mod.stage)}
                className={`whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono font-bold transition-all border ${
                  active
                    ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] border-transparent shadow-lg'
                    : 'bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#304B32] border-white/10 dark:border-white/10 light:border-[#E6D9C4] hover:border-[#B8A7FF]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {mod.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
