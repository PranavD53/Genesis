import React from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { VentureProvider, useVenture } from './context/VentureContext';
import { FlowingLinesBackground } from './components/common/FlowingLinesBackground';
import { AmbientGlow } from './components/common/AmbientGlow';
import { FloatingNavBar } from './components/common/FloatingNavBar';
import { VentureModuleNav } from './components/common/VentureModuleNav';
import { TransitionScreen } from './components/common/TransitionScreen';
import { FocusedOpeningScreen } from './components/opening/FocusedOpeningScreen';
import { ConversationalIntake } from './components/input/ConversationalIntake';
import { BusinessDNAOrbit } from './components/venture/BusinessDNAOrbit';
import { MarketAnalysisView } from './components/analysis/MarketAnalysisView';
import { CompetitorMatrixView } from './components/analysis/CompetitorMatrixView';
import { BusinessModelView } from './components/analysis/BusinessModelView';
import { FinancialScenariosView } from './components/analysis/FinancialScenariosView';
import { RiskOpportunityRadar } from './components/decision/RiskOpportunityRadar';
import { ResourcesAndLaunchKitView } from './components/resources/ResourcesAndLaunchKitView';
import { VentureOperatingSystemView } from './components/operate/VentureOperatingSystemView';
import { FinalVentureArtifact } from './components/roadmap/FinalVentureArtifact';
import { ContinuousSignalFeed } from './components/intelligence/ContinuousSignalFeed';
import { CofounderDrawer } from './components/cofounder/CofounderDrawer';
import { AuthProvider } from './context/AuthContext';
import { AuthModal } from './components/auth/AuthModal';
import { AccountSettingsModal } from './components/auth/AccountSettingsModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const MainContent: React.FC = () => {
  const { currentStage, setStage, isProcessing } = useVenture();

  return (
    <main className="relative z-10 min-h-screen">
      {/* 1. Landing Page (Kept as is) */}
      {currentStage === 'opening' && <FocusedOpeningScreen />}

      {/* 2. Prompt-Driven Conversational Intake (No checkboxes or manual forms) */}
      {currentStage === 'input-1' && <ConversationalIntake />}

      {/* Transition while Live Search & LLM Build the Complete Venture Operating System */}
      {currentStage === 'trans-dna' && (
        <TransitionScreen
          label="Building Your Venture Operating System…"
          quote="Surveying all 11 risk areas, 12–24 month cash forecast, legal & DPIIT resources, validation sprint, and 90-day roadmap…"
          durationMs={700}
          waitWhile={isProcessing}
          onComplete={() => setStage('dna')}
        />
      )}

      {/* 3. Venture Operating System Modules */}
      {currentStage === 'dna' && <BusinessDNAOrbit />}
      {currentStage === 'market' && <MarketAnalysisView />}
      {currentStage === 'competitor' && <CompetitorMatrixView />}
      {currentStage === 'business' && <BusinessModelView />}
      {currentStage === 'financial' && <FinancialScenariosView />}
      {currentStage === 'decisions' && <RiskOpportunityRadar />}
      {currentStage === 'resources' && <ResourcesAndLaunchKitView />}
      {currentStage === 'operate' && <VentureOperatingSystemView />}
      {currentStage === 'roadmap' && <FinalVentureArtifact />}
      {currentStage === 'strategy' && <ContinuousSignalFeed />}
    </main>
  );
};

const AppLayout: React.FC = () => {
  const { currentStage } = useVenture();

  return (
    <div className="relative min-h-screen font-sans text-slate-900 dark:text-white bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] transition-colors duration-300 overflow-x-hidden">
      <AmbientGlow />
      <FlowingLinesBackground />
      <FloatingNavBar />
      <VentureModuleNav />
      <MainContent />
      {currentStage !== 'opening' && currentStage !== 'input-1' && <CofounderDrawer />}
      <AuthModal />
      <AccountSettingsModal />
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <VentureProvider>
            <AppLayout />
          </VentureProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
