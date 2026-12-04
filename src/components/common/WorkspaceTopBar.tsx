import React from 'react';
import { Menu } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { ventureDisplayName } from '../../services/ventureName';
import { MODULE_LABELS, isModuleStage } from '../../data/ventureModules';
import { HeaderActions } from './HeaderActions';
import { SaveStatusBadge, VersionHistoryMenu } from './VentureModuleNav';

/** The workspace's top bar: where you are, whether it's saved, and the account controls. */
export const WorkspaceTopBar: React.FC<{ onOpenNav: () => void }> = ({ onOpenNav }) => {
  const { currentStage, venture } = useVenture();
  const page = isModuleStage(currentStage) ? MODULE_LABELS[currentStage] : '';
  const ventureName = ventureDisplayName(venture.startupDetails, '');

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 bg-canvas/90 backdrop-blur border-b border-ink/10 print:hidden">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenNav}
          className="lg:hidden p-2 -ml-2 rounded-lg text-muted hover:text-ink hover:bg-ink/5"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <p className="flex items-center gap-2 min-w-0 text-sm">
          {ventureName && (
            <>
              <span className="hidden sm:inline max-w-[16rem] truncate text-muted" title={ventureName}>
                {ventureName}
              </span>
              <span className="hidden sm:inline text-faint" aria-hidden="true">
                /
              </span>
            </>
          )}
          <span className="font-semibold text-ink truncate">{page}</span>
        </p>
        <span className="hidden md:inline-flex ml-1">
          <SaveStatusBadge />
        </span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <span className="hidden sm:block">
          <VersionHistoryMenu />
        </span>
        <HeaderActions accountOnMobile />
      </div>
    </header>
  );
};
