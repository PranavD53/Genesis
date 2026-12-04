import React from 'react';

/**
 * Animated Interactive Venture Intelligence Neural Canvas
 * Features levitating metric nodes, slow ring rotation, and calm central hub
 * Dark Theme: Black + White + Grey + Silver + Lilac
 * Light Theme: Cream + Beige + White + Lime Green + Lemon Yellow
 */
export const AnimatedVentureNeuralCanvas: React.FC = () => {
  return (
    <div className="relative w-full max-w-4xl mx-auto h-[420px] sm:h-[460px] rounded-3xl overflow-hidden mt-6 border border-ink/10 bg-canvas flex items-center justify-center p-6 shadow-2xl">
      
      {/* 1. Atmospheric Ambient Glow Orbs */}
      <div className="absolute top-10 left-12 w-72 h-72 rounded-full bg-brand/15 blur-3xl animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-10 right-12 w-80 h-80 rounded-full bg-brand/15 blur-3xl animate-pulse-slow pointer-events-none" />

      {/* 2. Concentric Animated Orbit Circles */}
      <div className="absolute w-[420px] h-[420px] rounded-full border border-dashed border-ink/10 animate-spin-slow opacity-40 pointer-events-none" />
      <div className="absolute w-[300px] h-[300px] rounded-full border border-ink/15 opacity-60 pointer-events-none" />
      <div className="absolute w-[190px] h-[190px] rounded-full border border-brand/30 opacity-70 pointer-events-none" />

      {/* 3. Connecting SVG Streams & Static Ambient Dots */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 800 460" fill="none">
        <path d="M 160 130 Q 400 230 640 130" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" className="text-brand/40" />
        <path d="M 160 330 Q 400 230 640 330" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" className="text-brand/40" />
        <path d="M 400 70 L 400 390" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" className="text-muted/30" />
        
        {/* Ambient Static Dots */}
        <circle cx="280" cy="180" r="3" fill="currentColor" className="text-brand/60" />
        <circle cx="520" cy="180" r="3" fill="currentColor" className="text-brand/60" />
      </svg>

      {/* 4. Floating Animated Metric Badges */}
      
      {/* Node 1: Market TAM (Top Left Floating) */}
      <div className="absolute top-[16%] left-[8%] sm:left-[12%] p-3.5 rounded-2xl bg-surface/90 border border-ink/10 shadow-xl backdrop-blur-md animate-float space-y-1 text-left">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand" />
          <span className="text-[11px] text-muted">Market TAM</span>
        </div>
        <div className="text-xs font-bold text-ink">₹28,500 Cr Target</div>
      </div>

      {/* Node 2: Unit Economics (Top Right Floating) */}
      <div className="absolute top-[16%] right-[8%] sm:right-[12%] p-3.5 rounded-2xl bg-surface/90 border border-ink/10 shadow-xl backdrop-blur-md animate-float-delayed space-y-1 text-left">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand" />
          <span className="text-[11px] text-muted">Revenue model</span>
        </div>
        <div className="text-xs font-bold text-ink">₹7,500/mo SaaS Fee</div>
      </div>

      {/* Node 3: Break-Even (Bottom Left Floating) */}
      <div className="absolute bottom-[16%] left-[8%] sm:left-[12%] p-3.5 rounded-2xl bg-surface/90 border border-ink/10 shadow-xl backdrop-blur-md animate-float-delayed space-y-1 text-left">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand" />
          <span className="text-[11px] text-muted">Financial runway</span>
        </div>
        <div className="text-xs font-bold text-ink">Break-Even Month 14</div>
      </div>

      {/* Node 4: Verdict (Bottom Right Floating) */}
      <div className="absolute bottom-[16%] right-[8%] sm:right-[12%] p-3.5 rounded-2xl bg-surface/90 border border-brand/40 shadow-xl backdrop-blur-md animate-float space-y-1 text-left">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand" />
          <span className="text-[11px] text-brand">Verdict</span>
        </div>
        <div className="text-xs font-bold text-ink">Promising venture</div>
      </div>

      {/* 5. Central Calm Genesis Focal Engine Core (No particles/emissions) */}
      <div className="relative z-10 w-36 h-36 rounded-full bg-canvas border-2 border-brand shadow-2xl shadow-brand/30 flex flex-col items-center justify-center p-4 text-center transition-transform hover:scale-105 cursor-pointer">
        <div className="w-2.5 h-2.5 rounded-full bg-brand animate-pulse mb-2" />
        <span className="text-xs font-bold text-ink">
          Genesis
        </span>
        <span className="text-[11px] text-muted mt-0.5">
          Intelligence
        </span>
      </div>

    </div>
  );
};

export const ConnectedArchitectureVisual: React.FC = () => {
  return (
    <div className="relative w-full max-w-4xl mx-auto p-8 rounded-3xl bg-surface/80 border border-ink/10 backdrop-blur-xl">
      <div className="text-center mb-8">
        <span className="text-xs text-brand">
          System architecture
        </span>
        <h3 className="font-display text-xl font-medium text-ink mt-1">
          How Genesis connects your venture
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left Inputs */}
        <div className="md:col-span-3 space-y-3">
          <div className="p-3 rounded-xl bg-canvas border border-ink/10 text-xs text-left transition-transform hover:-translate-y-0.5">
            <span className="text-muted block text-[11px]">Input 01</span>
            <span className="text-ink">Founder idea & problem</span>
          </div>
          <div className="p-3 rounded-xl bg-canvas border border-ink/10 text-xs text-left transition-transform hover:-translate-y-0.5">
            <span className="text-muted block text-[11px]">Input 02</span>
            <span className="text-ink">Target customer needs</span>
          </div>
          <div className="p-3 rounded-xl bg-canvas border border-ink/10 text-xs text-left transition-transform hover:-translate-y-0.5">
            <span className="text-muted block text-[11px]">Input 03</span>
            <span className="text-ink">Initial capital & runway</span>
          </div>
        </div>

        {/* Center Convergence */}
        <div className="md:col-span-6 flex flex-col items-center justify-center p-6 rounded-2xl bg-surface border border-brand/30 text-center relative shadow-sm">
          <div className="w-12 h-12 rounded-full bg-brand/20 border border-brand flex items-center justify-center mb-3">
            <div className="w-3 h-3 rounded-full bg-brand animate-pulse" />
          </div>
          <span className="text-xs text-brand block font-bold">
            Genesis engine
          </span>
          <h4 className="text-sm font-medium text-ink mt-1">
            Venture synthesis & signal processing
          </h4>
          <div className="mt-4 grid grid-cols-3 gap-2 w-full text-[11px] text-muted">
            <span className="p-1.5 rounded bg-ink/5 border border-ink/5">Market</span>
            <span className="p-1.5 rounded bg-ink/5 border border-ink/5">Model</span>
            <span className="p-1.5 rounded bg-ink/5 border border-ink/5">Finance</span>
          </div>
        </div>

        {/* Right Output */}
        <div className="md:col-span-3 space-y-3">
          <div className="p-3 rounded-xl bg-canvas border border-brand/40 text-xs text-left transition-transform hover:-translate-y-0.5">
            <span className="text-brand block text-[11px] font-bold">Output 01</span>
            <span className="text-ink">Strategic verdict</span>
          </div>
          <div className="p-3 rounded-xl bg-canvas border border-brand/40 text-xs text-left transition-transform hover:-translate-y-0.5">
            <span className="text-brand block text-[11px] font-bold">Output 02</span>
            <span className="text-ink">Execution roadmap</span>
          </div>
        </div>
      </div>
    </div>
  );
};
