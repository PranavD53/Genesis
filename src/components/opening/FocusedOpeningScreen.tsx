import React from 'react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { AnimatedVentureNeuralCanvas, ConnectedArchitectureVisual } from '../common/EternaCloudVisuals';
import { Reveal } from '../common/Reveal';
import { ArrowRight, Sparkles } from 'lucide-react';

export const FocusedOpeningScreen: React.FC = () => {
  const { setStage, loadDemoVenture, resetVenture } = useVenture();
  const { user, openAuthModal } = useAuth();

  const handleStartVenture = () => {
    if (!user) {
      openAuthModal('register', () => {
        resetVenture('input-1');
      });
      return;
    }
    resetVenture('input-1');
  };

  return (
    <div className="w-full min-h-screen bg-canvas text-ink space-y-16 lg:space-y-20 pt-28 sm:pt-32 pb-16 px-4 sm:px-12 overflow-x-hidden transition-colors duration-300">
      
      {/* ============================================================ */}
      {/* 1. HERO SECTION (24-40px Element Spacing, 60-90px Section)   */}
      {/* ============================================================ */}
      <section className="max-w-6xl mx-auto relative text-center pt-2">
        
        {/* Center Hero Content */}
        <div className="max-w-3xl mx-auto space-y-4 text-center z-10">
          
          {/* Hero Badge */}
          <Reveal delay={0} direction="up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs bg-surface border border-ink/10 text-brand shadow-md hover:scale-105 transition-transform cursor-pointer">
              <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
              AI-powered venture intelligence
            </div>
          </Reveal>

          {/* Main Headline */}
          <Reveal delay={90} direction="up">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-ink leading-[1.08]">
              Turn your startup idea <br />
              into a clear venture decision.
            </h1>
          </Reveal>

          {/* Short Slogan & Concise Supporting Copy */}
          <Reveal delay={180} direction="up">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-brand block">
                Understand. Analyze. Decide. Execute.
              </span>
              <p className="text-sm sm:text-base text-muted leading-relaxed max-w-2xl mx-auto font-normal">
                Genesis connects venture understanding, market intelligence, business model, and financial viability into one connected workflow.
              </p>
            </div>
          </Reveal>

          {/* Action CTAs */}
          <Reveal delay={270} direction="up">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={handleStartVenture}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-9 py-3.5 rounded-full text-xs font-medium bg-brand text-on-brand shadow-2xl shadow-brand/20 transition-all hover:scale-105 active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                Start your venture
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  const el = document.getElementById('workflow');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full text-xs font-medium bg-surface border border-ink/10 text-muted hover:text-ink transition-colors"
              >
                Explore Genesis
              </button>
            </div>
          </Reveal>
        </div>

        {/* Levitating Animated Neural Canvas */}
        <Reveal delay={380} direction="up">
          <AnimatedVentureNeuralCanvas />
        </Reveal>
      </section>

      {/* ============================================================ */}
      {/* 2. SECTION 2: EVOLUTIONARY PATHWAY (#workflow)               */}
      {/* ============================================================ */}
      <section id="workflow" className="scroll-mt-28 max-w-6xl mx-auto space-y-6 border-t border-ink/10 pt-12 lg:pt-16 text-left">
        <Reveal delay={0} direction="up">
          <div className="max-w-2xl space-y-1">
            <span className="text-xs text-brand">
              Evolutionary pathway
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              From idea to intelligent decision.
            </h2>
            <p className="text-xs text-muted">
              Understand. Analyze. Model. Validate. Decide. Execute.
            </p>
          </div>
        </Reveal>

        {/* Sequential 01-06 Workflow Nodes */}
        <div className="relative pt-2">
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-px bg-ink/10 -translate-y-1/2" />
          
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 relative z-10 text-center">
            {[
              { label: 'Understand', desc: 'Core DNA' },
              { label: 'Analyze', desc: 'Market Signal' },
              { label: 'Model', desc: 'Value Flow' },
              { label: 'Validate', desc: 'Economics' },
              { label: 'Decide', desc: 'Verdict' },
              { label: 'Execute', desc: 'Roadmap' }
            ].map((step, idx) => (
              <Reveal key={idx} delay={idx * 80} direction="up">
                <div className="flex flex-col items-center space-y-2 group cursor-pointer">
                  <div className="w-12 h-12 rounded-full bg-surface border border-brand/30 text-brand flex items-center justify-center text-xs group-hover:scale-105 group-hover:bg-brand group-hover:text-on-brand transition-all duration-300 shadow-lg">
                    0{idx + 1}
                  </div>
                  <span className="text-xs font-medium text-ink">
                    {step.label}
                  </span>
                  <span className="text-xs text-muted">
                    {step.desc}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. SECTION 3: CORE CAPABILITIES (#capabilities)              */}
      {/* ============================================================ */}
      <section id="capabilities" className="scroll-mt-28 max-w-6xl mx-auto space-y-8 border-t border-ink/10 pt-12 lg:pt-16 text-left">
        <Reveal delay={0} direction="up">
          <div className="max-w-2xl space-y-1">
            <span className="text-xs text-brand">
              Core capabilities
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              Everything important. One connected view.
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-6 border-y border-ink/10 py-6">
          {[
            { num: '01', title: 'Venture understanding', headline: 'Clarify identity, customer pain, and differentiation.', desc: 'Consolidates founder context into an evolving Business DNA graph.' },
            { num: '02', title: 'Market intelligence', headline: 'Map TAM/SAM/SOM, market growth, and competitive gap.', desc: 'Synthesizes market dynamics with clear status labels (Reported, Estimated, AI-derived).' },
            { num: '03', title: 'Business model', headline: 'Connect value creation to sustainable revenue mechanics.', desc: 'Visualizes the flow from customer acquisition to unit economic profitability.' },
            { num: '04', title: 'Financial viability', headline: 'Evaluate capital efficiency, monthly burn, runway, and break-even.', desc: 'Simulates Conservative, Base, and Aggressive revenue trajectories.' },
            { num: '05', title: 'Strategic decision', headline: 'Synthesize overall verdict, strengths, constraints, and mitigations.', desc: 'Delivers an authoritative assessment (Promising, Caution, High Risk) with actionable steps.' },
            { num: '06', title: 'Execution roadmap', headline: 'Transform strategic verdict into a phased execution plan.', desc: 'Defines clear 4-phase milestones and immediate founder action items.' }
          ].map((item, idx) => (
            <Reveal key={idx} delay={(idx % 2) * 100} direction="up">
              <div className="space-y-1 pb-4 border-b border-ink/5 group transition-transform hover:-translate-y-0.5">
                <span className="text-xs text-brand block font-bold">
                  {item.num} / {item.title}
                </span>
                <h3 className="text-base font-medium text-ink">
                  {item.headline}
                </h3>
                <p className="text-xs text-muted leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. SECTION 4: SYSTEM ARCHITECTURE (#architecture)            */}
      {/* ============================================================ */}
      <section id="architecture" className="scroll-mt-28 max-w-6xl mx-auto space-y-6 border-t border-ink/10 pt-12 lg:pt-16">
        <Reveal delay={0} direction="up">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <span className="text-xs text-brand">
              System design
            </span>
            <h2 className="font-display text-3xl font-medium tracking-tight text-ink">
              Connecting input to strategic direction.
            </h2>
          </div>
        </Reveal>

        <Reveal delay={120} direction="up">
          <ConnectedArchitectureVisual />
        </Reveal>
      </section>

      {/* ============================================================ */}
      {/* 5. SECTION 5: PARADIGM SHIFT (#contrast)                     */}
      {/* ============================================================ */}
      <section id="contrast" className="scroll-mt-28 max-w-5xl mx-auto space-y-6 border-t border-ink/10 pt-12 lg:pt-16 text-left">
        <Reveal delay={0} direction="up">
          <div className="space-y-1">
            <span className="text-xs text-brand">
              Paradigm shift
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              Stop evaluating your venture in pieces.
            </h2>
          </div>
        </Reveal>

        <div className="space-y-3">
          {[
            { from: 'Fragmented research in scattered docs', to: 'Connected venture intelligence workflow' },
            { from: 'Unclear customer & problem assumptions', to: 'Structured evidence-backed analysis' },
            { from: 'Disconnected financial thinking', to: 'Validated break-even & runway economics' },
            { from: 'Uncertain next steps & paralysis', to: 'Phased actionable execution roadmap' }
          ].map((item, idx) => (
            <Reveal key={idx} delay={idx * 80} direction="up">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3.5 rounded-xl bg-surface/60 border border-ink/5 transition-all hover:border-brand/40">
                <div className="md:col-span-5 text-xs text-muted">
                  {item.from}
                </div>
                <div className="md:col-span-2 flex justify-center text-brand font-bold">
                  →
                </div>
                <div className="md:col-span-5 text-xs font-medium text-ink">
                  {item.to}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. FINAL CTA SECTION                                         */}
      {/* ============================================================ */}
      <section className="max-w-4xl mx-auto text-center space-y-5 border-t border-ink/10 pt-12 lg:pt-16">
        <Reveal delay={0} direction="up">
          <div className="space-y-2">
            <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-ink">
              Your idea. <br />
              A clearer way forward.
            </h2>
            <p className="text-sm text-muted">
              Move from assumptions to a structured venture decision.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120} direction="up">
          <div>
            <button
              onClick={handleStartVenture}
              className="inline-flex items-center gap-2 px-9 py-4 rounded-full text-xs font-medium bg-brand text-on-brand shadow-2xl transition-all hover:scale-105 active:scale-95"
            >
              Start your venture
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </Reveal>
      </section>

    </div>
  );
};
