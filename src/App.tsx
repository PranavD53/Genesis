import React, { Suspense, lazy, useEffect } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { motion as motionTokens } from './design-system/tokens';
import { ThemeProvider } from './context/ThemeContext';
import { VentureProvider, useVenture } from './context/VentureContext';
import { FloatingNavBar } from './components/common/FloatingNavBar';
import { TransitionScreen } from './components/common/TransitionScreen';
import { PressLanding } from './components/landing/PressLanding';
import { AuthProvider } from './context/AuthContext';
import { AuthModal } from './components/auth/AuthModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Toaster } from './components/common/Toaster';
import { useStageRouting } from './hooks/useStageRouting';
import { WorkspaceTopBar } from './components/common/WorkspaceTopBar';
import { isModuleStage } from './data/ventureModules';

// Stage views are code-split: the landing screen loads first, the rest on demand (and prefetched when idle).
const loaders = {
  ConversationalIntake: () => import('./components/input/ConversationalIntake'),
  VentureLibrary: () => import('./components/library/VentureLibrary'),
  VentureOverview: () => import('./components/overview/VentureOverview'),
  BusinessDNAOrbit: () => import('./components/venture/BusinessDNAOrbit'),
  MarketAnalysisView: () => import('./components/analysis/MarketAnalysisView'),
  CompetitorMatrixView: () => import('./components/analysis/CompetitorMatrixView'),
  BusinessModelView: () => import('./components/analysis/BusinessModelView'),
  FinancialScenariosView: () => import('./components/analysis/FinancialScenariosView'),
  RiskOpportunityRadar: () => import('./components/decision/RiskOpportunityRadar'),
  ResourcesAndLaunchKitView: () => import('./components/resources/ResourcesAndLaunchKitView'),
  VentureOperatingSystemView: () => import('./components/operate/VentureOperatingSystemView'),
  MoneyDeskView: () => import('./components/money/MoneyDeskView'),
  DocumentVaultView: () => import('./components/documents/DocumentVaultView'),
  FinalVentureArtifact: () => import('./components/roadmap/FinalVentureArtifact'),
  ContinuousSignalFeed: () => import('./components/intelligence/ContinuousSignalFeed'),
  ActivityLogView: () => import('./components/activity/ActivityLogView'),
  NovaPanel: () => import('./components/nova/NovaPanel'),
  AccountSettingsModal: () => import('./components/auth/AccountSettingsModal'),
};
const SharedVentureView = lazy(() =>
  import('./components/share/SharedVentureView').then(m => ({ default: m.SharedVentureView }))
);
const ConversationalIntake = lazy(() => loaders.ConversationalIntake().then(m => ({ default: m.ConversationalIntake })));
const VentureLibrary = lazy(() => loaders.VentureLibrary().then(m => ({ default: m.VentureLibrary })));
const VentureOverview = lazy(() => loaders.VentureOverview().then(m => ({ default: m.VentureOverview })));
const BusinessDNAOrbit = lazy(() => loaders.BusinessDNAOrbit().then(m => ({ default: m.BusinessDNAOrbit })));
const MarketAnalysisView = lazy(() => loaders.MarketAnalysisView().then(m => ({ default: m.MarketAnalysisView })));
const CompetitorMatrixView = lazy(() => loaders.CompetitorMatrixView().then(m => ({ default: m.CompetitorMatrixView })));
const BusinessModelView = lazy(() => loaders.BusinessModelView().then(m => ({ default: m.BusinessModelView })));
const FinancialScenariosView = lazy(() => loaders.FinancialScenariosView().then(m => ({ default: m.FinancialScenariosView })));
const RiskOpportunityRadar = lazy(() => loaders.RiskOpportunityRadar().then(m => ({ default: m.RiskOpportunityRadar })));
const ResourcesAndLaunchKitView = lazy(() => loaders.ResourcesAndLaunchKitView().then(m => ({ default: m.ResourcesAndLaunchKitView })));
const VentureOperatingSystemView = lazy(() => loaders.VentureOperatingSystemView().then(m => ({ default: m.VentureOperatingSystemView })));
const MoneyDeskView = lazy(() => loaders.MoneyDeskView().then(m => ({ default: m.MoneyDeskView })));
const DocumentVaultView = lazy(() => loaders.DocumentVaultView().then(m => ({ default: m.DocumentVaultView })));
const ActivityLogView = lazy(() => loaders.ActivityLogView().then(m => ({ default: m.ActivityLogView })));
const FinalVentureArtifact = lazy(() => loaders.FinalVentureArtifact().then(m => ({ default: m.FinalVentureArtifact })));
const ContinuousSignalFeed = lazy(() => loaders.ContinuousSignalFeed().then(m => ({ default: m.ContinuousSignalFeed })));
const NovaPanel = lazy(() => loaders.NovaPanel().then(m => ({ default: m.NovaPanel })));
const AccountSettingsModal = lazy(() => loaders.AccountSettingsModal().then(m => ({ default: m.AccountSettingsModal })));

function usePrefetchViews() {
  useEffect(() => {
    const run = () => Object.values(loaders).forEach(load => load().catch(() => undefined));
    const w = window as any;
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(run, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = setTimeout(run, 2000);
    return () => clearTimeout(id);
  }, []);
}

const ViewFallback: React.FC = () => (
  <div role="status" className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-4" aria-label="Loading">
    <div className="h-10 w-2/5 rounded-lg bg-sand/40 animate-pulse" />
    <div className="grid gap-4 sm:grid-cols-3">
      {[0, 1, 2].map(i => (
        <div key={i} className="h-32 rounded-xl bg-sand/30 animate-pulse" />
      ))}
    </div>
    <div className="h-64 rounded-xl bg-sand/30 animate-pulse" />
    <span className="sr-only">Loading…</span>
  </div>
);

// Paced by time (the build is one server round-trip after the web search), so they're indicative.
const BUILD_STEPS = [
  { label: 'Searching the live web for peers, funding & locations', startsAt: 0 },
  { label: 'Sizing the market & mapping competitors', startsAt: 12 },
  { label: 'Modelling a 12–24 month cash forecast', startsAt: 28 },
  { label: 'Scoring 11 risk areas', startsAt: 45 },
  { label: 'Writing your 90-day roadmap', startsAt: 60 }
];

const MainContent: React.FC = () => {
  const { currentStage, setStage, isProcessing, cancelGeneration } = useVenture();

  return (
    <main id="main-content" tabIndex={-1} className="relative z-10 min-h-screen focus:outline-none">
      <Suspense fallback={<ViewFallback />}>
      {/* Each screen fades in. Opacity only: a transform here would trap the landing's fixed 3D stage and pinned sections. */}
      <motion.div
        key={currentStage}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: motionTokens.duration.slow, ease: motionTokens.ease }}
      >
      {/* 1. Landing page */}
      {currentStage === 'opening' && <PressLanding />}

      {/* 2. Prompt-Driven Conversational Intake (No checkboxes or manual forms) */}
      {currentStage === 'input-1' && <ConversationalIntake />}

      {/* Transition while Live Search & LLM Build the Complete Venture Operating System */}
      {currentStage === 'trans-dna' && (
        <TransitionScreen
          label="Building Your Venture Operating System…"
          quote="Surveying all 11 risk areas, 12–24 month cash forecast, legal & DPIIT resources, validation sprint, and 90-day roadmap…"
          durationMs={700}
          waitWhile={isProcessing}
          steps={BUILD_STEPS}
          onCancel={cancelGeneration}
          onComplete={() => setStage('library')}
        />
      )}

      {/* 3. The library: every module is a book on a shelf */}
      {currentStage === 'library' && <VentureLibrary />}

      {/* 4. Venture Operating System Modules */}
      {currentStage === 'overview' && <VentureOverview />}
      {currentStage === 'dna' && <BusinessDNAOrbit />}
      {currentStage === 'market' && <MarketAnalysisView />}
      {currentStage === 'competitor' && <CompetitorMatrixView />}
      {currentStage === 'business' && <BusinessModelView />}
      {currentStage === 'financial' && <FinancialScenariosView />}
      {currentStage === 'decisions' && <RiskOpportunityRadar />}
      {currentStage === 'resources' && <ResourcesAndLaunchKitView />}
      {currentStage === 'operate' && <VentureOperatingSystemView />}
      {currentStage === 'money' && <MoneyDeskView />}
      {currentStage === 'documents' && <DocumentVaultView />}
      {currentStage === 'roadmap' && <FinalVentureArtifact />}
      {currentStage === 'strategy' && <ContinuousSignalFeed />}
      {currentStage === 'activity' && <ActivityLogView />}
      </motion.div>
      </Suspense>
    </main>
  );
};

const AppLayout: React.FC = () => {
  const { currentStage } = useVenture();
  usePrefetchViews();
  useStageRouting();

  return (
    <div className="relative min-h-screen font-sans text-ink transition-colors duration-300 overflow-x-clip">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {isModuleStage(currentStage) ? (
        <>
          <WorkspaceTopBar />
          <MainContent />
        </>
      ) : currentStage === 'library' || currentStage === 'opening' ? (
        // The library and the landing page bring their own top bars.
        <MainContent />
      ) : (
        <>
          <FloatingNavBar />
          <MainContent />
        </>
      )}
      <Suspense fallback={null}>
        {currentStage !== 'opening' && currentStage !== 'input-1' && <NovaPanel />}
        <AccountSettingsModal />
      </Suspense>
      <AuthModal />
      <Toaster />
    </div>
  );
};

export function App() {
  // Public read-only brief: no sign-in, no workspace.
  const shareToken = window.location.pathname.match(/^\/share\/([A-Za-z0-9_-]+)\/?$/)?.[1];
  if (shareToken) {
    return (
      <ErrorBoundary>
        <ThemeProvider>
          <Suspense fallback={<ViewFallback />}>
            <SharedVentureView token={shareToken} />
          </Suspense>
        </ThemeProvider>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <VentureProvider>
            {/* Visitors who ask for reduced motion get instant changes everywhere Motion animates. */}
            <MotionConfig reducedMotion="user">
              <AppLayout />
            </MotionConfig>
          </VentureProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
