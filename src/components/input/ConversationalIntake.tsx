import React, { useState, useRef, useEffect } from 'react';
import { useVenture } from '../../context/VentureContext';
import { ChatMessageRenderer } from '../common/ChatMessageRenderer';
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
    <div className="w-full min-h-screen flex flex-col justify-between pt-28 pb-12 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col justify-between space-y-6 text-left">
        {/* Header & Live Extracted Summary Strip */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs text-brand font-bold block">
                Genesis venture operating system • prompt intake
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-ink mt-1">
                How can I help build your business?
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setStage('opening')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm text-muted hover:text-ink bg-ink/5 border border-ink/10 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>

          {/* Live Understanding Pills (No manual forms or checkboxes!) */}
          {userTurnCount > 0 && (
            <div className="p-3.5 rounded-2xl bg-surface/90 border border-ink/10 space-y-2 animate-in fade-in duration-300">
              <div className="flex items-center justify-between text-xs">
                <span className="text-brand font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-positive" />
                  Understood venture context ({intakeReadiness.score}% Ready)
                </span>
                {venture.startupDetails.name && (
                  <span className="text-ink font-bold">
                    {venture.startupDetails.name}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs">
                {venture.startupDetails.industry && (
                  <span className="px-2.5 py-1 rounded-full bg-ink/10 text-ink">
                    Sector: {venture.startupDetails.industry}
                  </span>
                )}
                {venture.startupDetails.location && (
                  <span className="px-2.5 py-1 rounded-full bg-positive/15 text-positive border border-positive/25">
                    Location: {venture.startupDetails.location}
                  </span>
                )}
                {venture.startupDetails.initialBudget && (
                  <span className="px-2.5 py-1 rounded-full bg-brand/15 text-brand border border-brand/30">
                    Budget: {venture.startupDetails.initialBudget}
                  </span>
                )}
                {venture.targetCustomers.primarySegment && (
                  <span className="px-2.5 py-1 rounded-full bg-ink/10 text-body">
                    Buyer: {venture.targetCustomers.primarySegment}
                  </span>
                )}
                {intakeReadiness.capturedHighlights.slice(0, 3).map((h, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-ink/5 text-muted">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Conversational Thread */}
        <div className="flex-1 min-h-[300px] max-h-[50vh] overflow-y-auto p-4 sm:p-6 rounded-3xl bg-surface/80 border border-ink/10 space-y-4">
          {intakeMessages.map(msg => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-brand/20 flex items-center justify-center text-brand shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`p-4 rounded-2xl max-w-[85%] text-sm sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-brand text-on-brand font-medium rounded-tr-none'
                    : 'bg-canvas border border-ink/10 text-ink rounded-tl-none'
                }`}
              >
                <ChatMessageRenderer content={msg.content} isUser={msg.role === 'user'} />
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-ink/10 flex items-center justify-center text-muted shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isExtracting && (
            <div className="flex items-center gap-2.5 text-sm text-brand p-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Extracting venture intelligence & checking requirements...</span>
            </div>
          )}

          {/* First-time starter examples */}
          {userTurnCount === 0 && !isExtracting && (
            <div className="pt-2 space-y-2">
              <span className="text-xs text-muted block">
                Or start instantly with a sample prompt:
              </span>
              <div className="flex flex-col gap-2">
                {EXAMPLE_PROMPTS.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPromptInput(ex)}
                    className="text-left p-3 rounded-xl bg-ink/5 hover:bg-ink/10 border border-ink/10 text-sm text-body transition-colors"
                  >
                    “{ex}”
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
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 p-3 rounded-2xl bg-surface border border-ink/15 shadow-xl"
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
              className="flex-1 px-3 py-2 bg-transparent text-sm text-ink placeholder-faint focus:outline-none resize-none"
            />
            <button
              type="submit"
              disabled={isExtracting || !promptInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-brand text-on-brand disabled:opacity-40 hover:scale-[1.02] active:scale-95 transition-all shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send Prompt
            </button>
          </form>

          {/* Launch Full Venture OS CTA (shows prominently as soon as user has entered prompt) */}
          {userTurnCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-brand/5 border border-brand/30">
              <div className="text-sm text-body">
                {intakeReadiness.isReady ? (
                  <span className="text-positive font-bold">
                    ✓ All core context captured! Ready to survey all 11 risks, resources, 12–24m cash forecast & 90-day plan.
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
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-sm font-bold bg-brand text-on-brand shadow-xl hover:scale-105 active:scale-95 transition-all shrink-0 disabled:opacity-40"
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
