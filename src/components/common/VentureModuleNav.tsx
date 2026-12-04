import React, { useEffect, useRef, useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { VentureSaveStatus, subscribeVentureSaveStatus } from '../../services/dataService';
import { useDialog } from '../../hooks/useDialog';
import { ventureDisplayName } from '../../services/ventureName';
import { MODULE_GROUPS, ModuleStage } from '../../data/ventureModules';
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronsUpDown,
  Cloud,
  Compass,
  FileText,
  FolderCheck,
  FolderLock,
  Gauge,
  HardDrive,
  History,
  Layers,
  LayoutDashboard,
  Loader2,
  Network,
  Plus,
  IndianRupee,
  ScrollText,
  ShieldAlert,
  TrendingUp,
  Wallet,
  X
} from 'lucide-react';

const ICONS: Record<ModuleStage, React.FC<{ className?: string }>> = {
  overview: LayoutDashboard,
  dna: Compass,
  market: TrendingUp,
  competitor: Network,
  business: Layers,
  financial: Wallet,
  decisions: ShieldAlert,
  resources: FolderCheck,
  roadmap: FileText,
  operate: Gauge,
  money: IndianRupee,
  documents: FolderLock,
  strategy: Activity,
  activity: ScrollText
};

const businessId = (b: any): string => b.id || b.startupDetails?.name || 'default';

/** Lists earlier versions of the venture (taken before each AI refinement) and restores one. */
export const VersionHistoryMenu: React.FC = () => {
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
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-ink/5 transition-colors"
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
          className="absolute right-0 mt-2 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-surface border border-ink/10 shadow-lg shadow-ink/10 p-1.5"
        >
          <p className="px-2.5 py-1.5 text-xs text-muted">Saved before each AI refinement, this session only.</p>
          <ul>
            {versionHistory.map((v, i) => (
              <li key={v.savedAt + i} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-ink/5">
                <span className="text-xs text-ink">
                  {v.label}
                  <span className="block text-faint">{new Date(v.savedAt).toLocaleTimeString()}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    restoreVersion(i);
                    setOpen(false);
                  }}
                  className="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold bg-brand text-on-brand hover:bg-brand-hover"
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
export const SaveStatusBadge: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const [status, setStatus] = useState<VentureSaveStatus>('idle');
  useEffect(() => subscribeVentureSaveStatus(setStatus), []);

  const base = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium shrink-0';
  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal('signin')}
        className={`${base} bg-caution/10 text-caution hover:bg-caution/15`}
      >
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        Not saved · Sign in to keep it
      </button>
    );
  }
  if (status === 'saving') {
    return (
      <span role="status" className={`${base} text-muted`}>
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
        className={`${base} bg-caution/10 text-caution`}
      >
        <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
        Saved on this device only
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span role="status" className={`${base} bg-negative/10 text-negative`}>
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        Last save failed · will retry on your next change
      </span>
    );
  }
  if (status === 'cloud') {
    return (
      <span role="status" className={`${base} text-muted`}>
        <Cloud className="w-3.5 h-3.5 text-positive" aria-hidden="true" />
        Saved
      </span>
    );
  }
  return null;
};

/** The active venture's name; opens a list of the founder's other ventures. */
const VentureSwitcher: React.FC<{ onNavigate: () => void }> = ({ onNavigate }) => {
  const { venture, businesses, activeBusinessId, switchBusiness, createNewBusiness, currentStage } = useVenture();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useDialog<HTMLDivElement>(open, () => setOpen(false), { trapFocus: false });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const name = ventureDisplayName(venture.startupDetails, 'Untitled venture');
  const meta = [venture.startupDetails.stage, venture.startupDetails.location].filter(Boolean).join(', ');

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border border-ink/10 bg-canvas hover:border-ink/25 text-left transition-colors"
      >
        <span className="min-w-0 flex-1">
          <span className="sr-only">Venture: </span>
          <span className="block text-sm font-semibold text-ink truncate" title={name}>
            {name}
          </span>
          {meta && <span className="block text-xs text-muted truncate">{meta}</span>}
        </span>
        <ChevronsUpDown className="w-4 h-4 text-faint shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Switch venture"
          tabIndex={-1}
          className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl bg-surface border border-ink/10 shadow-lg shadow-ink/10 p-1.5"
        >
          <p className="px-2.5 pt-1.5 pb-1 text-xs text-faint">Your ventures</p>
          {businesses.length > 0 ? (
            <ul className="max-h-64 overflow-y-auto">
              {businesses.map(b => {
                const bid = businessId(b);
                const active = bid === activeBusinessId;
                return (
                  <li key={bid}>
                    <button
                      type="button"
                      aria-current={active ? 'true' : undefined}
                      onClick={() => {
                        setOpen(false);
                        if (!active) switchBusiness(bid, currentStage);
                        onNavigate();
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm text-left transition-colors ${
                        active ? 'bg-brand/10 text-ink font-semibold' : 'text-body hover:bg-ink/5'
                      }`}
                    >
                      <span className="truncate flex-1" title={ventureDisplayName(b.startupDetails)}>
                        {ventureDisplayName(b.startupDetails)}
                      </span>
                      {active && <Check className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-2.5 py-2 text-sm font-semibold text-ink truncate">{name}</p>
          )}
          <div className="mt-1 pt-1 border-t border-ink/10">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate();
                createNewBusiness();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm font-medium text-brand hover:bg-brand/10 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              New venture
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const SidebarContent: React.FC<{ onNavigate: () => void; onClose?: () => void }> = ({ onNavigate, onClose }) => {
  const { currentStage, setStage, unreadNotificationCount, createNewBusiness } = useVenture();
  const go = (stage: Parameters<typeof setStage>[0]) => {
    setStage(stage);
    onNavigate();
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2 h-14 px-4 shrink-0 border-b border-ink/10">
        <button type="button" onClick={() => go('opening')} className="flex items-center gap-2.5 rounded-lg" aria-label="Genesis home">
          <span
            className="w-7 h-7 rounded-md bg-brand text-on-brand font-display text-base font-semibold flex items-center justify-center"
            aria-hidden="true"
          >
            G
          </span>
          <span className="font-display text-lg font-semibold text-ink">Genesis</span>
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-lg text-muted hover:text-ink hover:bg-ink/5"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="px-3 pt-4 pb-3 shrink-0">
        <VentureSwitcher onNavigate={onNavigate} />
      </div>

      <nav aria-label="Venture modules" className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {MODULE_GROUPS.map(group => (
          <div key={group.title || 'start'}>
            {group.title && <p className="px-3 mb-1 text-xs font-medium text-faint">{group.title}</p>}
            <ul className="space-y-0.5">
              {group.items.map(item => {
                const Icon = ICONS[item.stage];
                const active = currentStage === item.stage;
                return (
                  <li key={item.stage}>
                    <button
                      type="button"
                      onClick={() => go(item.stage)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                        active ? 'bg-brand/10 text-ink font-semibold' : 'text-body hover:bg-ink/5 hover:text-ink'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand' : 'text-faint'}`} aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                      {item.stage === 'strategy' && unreadNotificationCount > 0 && (
                        <span className="ml-auto min-w-[20px] px-1.5 rounded-full bg-negative/10 text-negative text-xs font-semibold text-center">
                          {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-3 py-3 shrink-0 border-t border-ink/10">
        <button
          type="button"
          onClick={() => {
            onNavigate();
            createNewBusiness();
          }}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-body hover:bg-ink/5 hover:text-ink transition-colors"
        >
          <Plus className="w-4 h-4 text-faint" aria-hidden="true" />
          New venture
        </button>
      </div>
    </>
  );
};

interface VentureModuleNavProps {
  /** Below lg the sidebar is a sheet the top bar's menu button opens. */
  sheetOpen: boolean;
  onCloseSheet: () => void;
}

/** The workspace sidebar: venture switcher and the modules, grouped by phase. */
export const VentureModuleNav: React.FC<VentureModuleNavProps> = ({ sheetOpen, onCloseSheet }) => {
  const sheetRef = useDialog<HTMLDivElement>(sheetOpen, onCloseSheet);

  // The sheet only exists below lg: close it if the window grows past that.
  useEffect(() => {
    if (!sheetOpen) return;
    const wide = window.matchMedia('(min-width: 1024px)');
    const onChange = () => wide.matches && onCloseSheet();
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, [sheetOpen, onCloseSheet]);

  return (
    <>
      <aside
        aria-label="Venture workspace"
        className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-surface border-r border-ink/10 print:hidden"
      >
        <SidebarContent onNavigate={() => undefined} />
      </aside>

      {sheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50 print:hidden">
          <div className="absolute inset-0 bg-ink/30" onClick={onCloseSheet} aria-hidden="true" />
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Venture workspace"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] flex flex-col bg-surface shadow-xl shadow-ink/20"
          >
            <SidebarContent onNavigate={onCloseSheet} onClose={onCloseSheet} />
          </div>
        </div>
      )}
    </>
  );
};
