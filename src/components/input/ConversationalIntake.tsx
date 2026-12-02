import React, { useState, useRef, useEffect } from 'react';
import { useVenture } from '../../context/VentureContext';
import { ChatMessageRenderer } from '../cofounder/ChatMessageRenderer';
import {
  Send,
  Sparkles,
  Bot,
  User,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';

const EXAMPLE_PROMPTS = [
  'I want to build a B2B SaaS tool helping small Indian dental clinics automate patient bookings and WhatsApp follow-ups.',
  'I want to launch a specialty cold-brew coffee brand in Bengaluru targeting remote tech workers.',
  'I want to start an eco-friendly D2C home cleaning refill subscription in Mumbai.'
];

export const ConversationalIntake: React.FC = () => {
  const {
    venture,
    intakeMessages,
    intakeReadiness,
    isExtracting,
    sendIntakePrompt,
    submitInitialFlow,
    setStage
  } = useVenture();

  const [promptInput, setPromptInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [intakeMessages, isExtracting]);

  const userTurnCount = intakeMessages.filter(m => m.role === 'user').length;

  const handleSubmitPrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!promptInput.trim() || isExtracting) return;

    const text = promptInput.trim();
    setPromptInput('');
    await sendIntakePrompt(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmitPrompt();
    }
  };

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-28 pb-12 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col justify-between space-y-6 text-left">
        {/* Header & Live Extracted Summary Strip */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] font-bold block">
                GENESIS VENTURE OPERATING SYSTEM â€¢ PROMPT INTAKE
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] mt-1">
                How can I help build your business?
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setStage('opening')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-mono text-[#A7A7AD] hover:text-white bg-white/5 border border-white/10 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>

          {/* Live Understanding Pills (No manual forms or checkboxes!) */}
          {userTurnCount > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#0B0B0D]/90 dark:bg-[#0B0B0D]/90 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2 font-mono animate-in fade-in duration-300">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Understood Venture Context ({intakeReadiness.score}% Ready)
                </span>
                {venture.startupDetails.name && (
                  <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-bold">
                    {venture.startupDetails.name}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs">
                {venture.startupDetails.industry && (
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    Sector: {venture.startupDetails.industry}
                  </span>
                )}
                {venture.startupDetails.location && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                    Location: {venture.startupDetails.location}
                  </span>
                )}
                {venture.startupDetails.initialBudget && (
                  <span className="px-2.5 py-1 rounded-full bg-[#B8A7FF]/15 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] border border-[#B8A7FF]/30">
                    Budget: {venture.startupDetails.initialBudget}
                  </span>
                )}
                {venture.targetCustomers.primarySegment && (
                  <span className="px-2.5 py-1 rounded-full bg-white/10 text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                    Buyer: {venture.targetCustomers.primarySegment}
                  </span>
                )}
                {intakeReadiness.capturedHighlights.slice(0, 3).map((h, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-white/5 text-[#A7A7AD]">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Conversational Thread */}
        <div className="flex-1 min-h-[300px] max-h-[50vh] overflow-y-auto p-4 sm:p-6 rounded-3xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-4 font-mono">
          {intakeMessages.map(msg => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-[#B8A7FF]/20 dark:bg-[#B8A7FF]/20 light:bg-[#D6AA35]/20 flex items-center justify-center text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#65A30D] shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`p-4 rounded-2xl max-w-[85%] text-sm sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] font-medium rounded-tr-none'
                    : 'bg-[#050505] dark:bg-[#050505] light:bg-white border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] rounded-tl-none'
                }`}
              >
                <ChatMessageRenderer content={msg.content} isUser={msg.role === 'user'} />
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[#A7A7AD] shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isExtracting && (
            <div className="flex items-center gap-2.5 text-sm text-[#B8A7FF] p-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Extracting venture intelligence & checking requirements...</span>
            </div>
          )}

          {/* First-time starter examples */}
          {userTurnCount === 0 && !isExtracting && (
            <div className="pt-2 space-y-2">
              <span className="text-xs uppercase tracking-wider text-[#A7A7AD] block">
                Or start instantly with a sample prompt:
              </span>
              <div className="flex flex-col gap-2">
                {EXAMPLE_PROMPTS.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPromptInput(ex)}
                    className="text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 dark:bg-white/5 dark:hover:bg-white/10 light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] transition-colors"
                  >
                    â€œ{ex}â€
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Single Prompt Input + Direct Venture OS Launch CTA */}
        <div className="space-y-3">
          <form
            onSubmit={handleSubmitPrompt}
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 p-3 rounded-2xl bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/15 dark:border-white/15 light:border-[#D6AA35]/40 shadow-xl"
          >
            <textarea
              rows={2}
              value={promptInput}
              onChange={e => setPromptInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isExtracting}
              placeholder={
                userTurnCount === 0
                  ? 'Describe your business idea in your own words...'
                  : 'Reply with the additional details above (or ask to adjust anything)...'
              }
              className="flex-1 px-3 py-2 bg-transparent text-sm text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B] placeholder-[#74747B] focus:outline-none resize-none font-mono"
            />
            <button
              type="submit"
              disabled={isExtracting || !promptInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-mono font-bold uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] disabled:opacity-40 hover:scale-[1.02] active:scale-95 transition-all shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send Prompt
            </button>
          </form>

          {/* Launch Full Venture OS CTA (shows prominently as soon as user has entered prompt) */}
          {userTurnCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-[#B8A7FF]/15 via-[#9180FF]/10 to-transparent border border-[#B8A7FF]/35 font-mono">
              <div className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                {intakeReadiness.isReady ? (
                  <span className="text-emerald-400 font-bold">
                    âœ“ All core context captured! Ready to survey all 11 risks, resources, 12â€“24m cash forecast & 90-day plan.
                  </span>
                ) : (
                  <span>
                    Reply above to sharpen accuracy, or launch now and Genesis will estimate defaults cleanly.
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={submitInitialFlow}
                disabled={isExtracting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-sm font-bold uppercase tracking-wider bg-gradient-to-r from-[#B8A7FF] to-[#9180FF] text-[#050505] shadow-xl hover:scale-105 active:scale-95 transition-all shrink-0 disabled:opacity-40"
              >
                <Sparkles className="w-4 h-4" />
                {intakeReadiness.isReady ? 'Build Venture Operating System' : 'Launch OS Now'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
