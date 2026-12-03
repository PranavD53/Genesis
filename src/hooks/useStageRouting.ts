import { useEffect, useRef } from 'react';
import { useVenture } from '../context/VentureContext';
import { useAuth } from '../context/AuthContext';
import { VentureEvolutionStage } from '../types/venture';
import { isUuid } from '../services/dataService';
import { trackStageView } from '../services/metrics';
import { ventureDisplayName } from '../services/ventureName';

/**
 * Keeps the address bar in step with the current screen, so Back/Forward, refresh and
 * bookmarks work:
 *   /                          landing
 *   /start                     intake chat
 *   /venture/<stage>?v=<id>    a module of one venture
 * The venture id lives in the query string so ids containing dots never look like file names.
 */

export const STAGE_TITLES: Partial<Record<VentureEvolutionStage, string>> = {
  dna: 'Blueprint & Validation',
  market: 'Market & Locations',
  competitor: 'Peers & Competition',
  business: 'Model & Marketing',
  financial: 'Cash Forecast & Loans',
  decisions: 'Risk Survey',
  resources: 'Resources & Launch Kit',
  operate: 'Operating OS & Experts',
  strategy: 'Live Daily Alerts',
  roadmap: '90-Day Brief'
};

type ModuleStage = Exclude<VentureEvolutionStage, 'opening' | 'input-1' | 'trans-dna'>;
const MODULE_STAGES = Object.keys(STAGE_TITLES) as ModuleStage[];

interface Route {
  stage: VentureEvolutionStage;
  ventureId: string | null;
}

function parseLocation(): Route | null {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { stage: 'opening', ventureId: null };
  if (path === '/start') return { stage: 'input-1', ventureId: null };
  const m = path.match(/^\/venture\/([a-z-]+)$/);
  if (m && (MODULE_STAGES as string[]).includes(m[1])) {
    return { stage: m[1] as VentureEvolutionStage, ventureId: new URLSearchParams(window.location.search).get('v') };
  }
  return null;
}

function buildUrl({ stage, ventureId }: Route): string | null {
  if (stage === 'opening') return '/';
  if (stage === 'input-1') return '/start';
  if (stage === 'trans-dna') return null;
  return `/venture/${stage}${ventureId ? `?v=${encodeURIComponent(ventureId)}` : ''}`;
}

function sameRoute(a: Route | null, b: Route): boolean {
  if (!a || a.stage !== b.stage) return false;
  return (MODULE_STAGES as string[]).includes(b.stage) ? a.ventureId === b.ventureId : true;
}

export function useStageRouting(): void {
  const { currentStage, venture, activeBusinessId, businesses, venturesSynced, setStage, switchBusiness } = useVenture();
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const ventureId: string | null = activeBusinessId || (venture as any).id || null;
  const current: Route = { stage: currentStage, ventureId };

  // A link straight to a venture module waits until that venture is loaded.
  const pendingRef = useRef<Route | null>(null);
  const askedSignInRef = useRef(false);
  const pendingStartRef = useRef(false);
  const prevRef = useRef<Route>(current);
  const mountedRef = useRef(false);
  // Latest values for the event listener and effects below (the context functions change every render).
  const stateRef = useRef({ current, businesses, setStage, switchBusiness, openAuthModal });
  stateRef.current = { current, businesses, setStage, switchBusiness, openAuthModal };

  useEffect(() => {
    const initial = parseLocation();
    if (initial && (MODULE_STAGES as string[]).includes(initial.stage)) pendingRef.current = initial;
    // /start reopens the intake (its draft is restored) once we know who is signed in.
    else if (initial?.stage === 'input-1') pendingStartRef.current = true;
    else if (initial?.stage !== 'opening') window.history.replaceState(null, '', '/');
  }, []);

  // Resolve a pending deep link once auth and the venture list are ready.
  useEffect(() => {
    if (pendingStartRef.current && !authLoading) {
      pendingStartRef.current = false;
      stateRef.current.setStage('input-1');
    }
    const pending = pendingRef.current;
    if (!pending || authLoading) return;
    if (!user) {
      if (!askedSignInRef.current) {
        askedSignInRef.current = true;
        stateRef.current.openAuthModal('signin');
      }
      return;
    }
    const found = pending.ventureId && businesses.some(b => ((b as any).id || b.startupDetails.name || 'default') === pending.ventureId);
    if (found) {
      pendingRef.current = null;
      stateRef.current.switchBusiness(pending.ventureId!, pending.stage);
    } else if (venturesSynced) {
      pendingRef.current = null;
      window.history.replaceState(null, '', '/');
    }
  }, [authLoading, user, businesses, venturesSynced]);

  // State -> URL
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = current;
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (pendingStartRef.current) return; // still waiting to reopen /start
    if (pendingRef.current) {
      // The user moved on before the linked venture loaded: drop the link.
      if (currentStage === 'opening') return;
      pendingRef.current = null;
    }
    const url = buildUrl(current);
    if (!url || sameRoute(parseLocation(), current)) return;

    const replace =
      // Finishing generation replaces the intake entry, so Back goes to the landing page, not a stale chat.
      prev.stage === 'trans-dna' ||
      // A browser-only venture being given its cloud id is the same page.
      (prev.stage === currentStage && !!prev.ventureId && !isUuid(prev.ventureId) && isUuid(ventureId));
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);

    if (prev.stage !== currentStage) window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStage, ventureId]);

  // URL -> state (Back / Forward)
  useEffect(() => {
    const onPopState = () => {
      pendingRef.current = null;
      const route = parseLocation();
      const { current: now, businesses: list, setStage, switchBusiness } = stateRef.current;
      if (!route) {
        window.history.replaceState(null, '', buildUrl(now) || '/');
        return;
      }
      if (sameRoute(route, now)) return;
      if (route.stage === 'opening' || route.stage === 'input-1') {
        setStage(route.stage);
        return;
      }
      if (route.ventureId === now.ventureId && now.stage !== 'opening' && now.stage !== 'input-1') {
        setStage(route.stage);
        return;
      }
      if (route.ventureId && list.some(b => ((b as any).id || b.startupDetails.name || 'default') === route.ventureId)) {
        switchBusiness(route.ventureId, route.stage);
        return;
      }
      // That venture isn't available any more (deleted, signed out, or an unsaved demo).
      window.history.replaceState(null, '', buildUrl(now) || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (currentStage !== 'trans-dna') trackStageView(currentStage);
  }, [currentStage]);

  // Tab title
  const name = ventureDisplayName(venture.startupDetails, '');
  useEffect(() => {
    const section = STAGE_TITLES[currentStage];
    document.title =
      currentStage === 'input-1'
        ? 'Describe your idea · Genesis'
        : currentStage === 'trans-dna'
        ? 'Building your venture… · Genesis'
        : section
        ? `${section}${name ? ` · ${name}` : ''} · Genesis`
        : 'Genesis Venture OS';
  }, [currentStage, name]);
}
