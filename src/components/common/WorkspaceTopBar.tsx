import React from 'react';
import { Library } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { ventureDisplayName } from '../../services/ventureName';
import { MODULE_LABELS, isModuleStage } from '../../data/ventureModules';
import { HeaderActions } from './HeaderActions';
import { SaveStatusBadge, VersionHistoryMenu } from './VentureModuleNav';

/** The workspace's top bar: the way back to the library, where you are, whether it's saved, and the account controls. */
export const WorkspaceTopBar: React.FC = () => {
  const { currentStage, venture, setStage } = useVenture();
  const page = isModuleStage(currentStage) ? MODULE_LABELS[currentStage] : '';
  const ventureName = ventureDisplayName(venture.startupDetails, '');

  return (
    <header className="sticky top-0 z-30 h-16 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 glass-bar border-b border-ink/10 print:hidden">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setStage('library')}
          className="inline-flex items-center gap-2 shrink-0 min-h-11 sm:min-h-0 px-2.5 py-1.5 -ml-2.5 rounded-lg text-sm font-medium text-body hover:text-ink hover:bg-ink/5 transition-colors"
        >
          <Library className="w-[18px] h-[18px] text-accent" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Library</span>
        </button>
        <p className="flex items-center gap-2 min-w-0 text-sm">
          <span className="text-faint" aria-hidden="true">
            /
          </span>
          {ventureName && (
            <>
              <span className="hidden md:inline max-w-[16rem] truncate text-muted" title={ventureName}>
                {ventureName}
              </span>
              <span className="hidden md:inline text-faint" aria-hidden="true">
                /
              </span>
            </>
          )}
          <span className="font-medium text-ink truncate">{page}</span>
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
