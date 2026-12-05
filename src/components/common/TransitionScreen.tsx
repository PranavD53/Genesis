import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

interface TransitionScreenProps {
  label: string;
  quote?: string;
  onComplete: () => void;
  durationMs?: number;
  waitWhile?: boolean;
  /**
   * What the long-running work is doing, in order, each with roughly when it starts (seconds).
   * These are paced by time, not reported by the server, so the last step stays open until the work ends.
   */
  steps?: Array<{ label: string; startsAt: number }>;
  /** Shows a Cancel button while waiting. */
  onCancel?: () => void;
}

export const TransitionScreen: React.FC<TransitionScreenProps> = ({
  label,
  quote,
  onComplete,
  durationMs = 600,
  waitWhile = false,
  steps,
  onCancel
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (waitWhile) return;
    const timer = setTimeout(() => {
      onCompleteRef.current();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, waitWhile]);

  useEffect(() => {
    if (!waitWhile) return;
    const started = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [waitWhile]);

  const activeIndex = steps ? Math.max(0, steps.filter(s => elapsed >= s.startsAt).length - 1) : -1;
  const mm = Math.floor(elapsed / 60);
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={waitWhile}
      className="fixed inset-0 z-50 bg-canvas backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center transition-opacity duration-300"
    >
      {/* The Genesis core, warming up: amber light inside two turning rings. */}
      <div className="absolute w-[420px] h-[420px] bg-accent/15 rounded-full blur-[110px] pointer-events-none" />
      <div className="relative mb-8 w-24 h-24 flex items-center justify-center" aria-hidden="true">
        <div className="absolute inset-0 rounded-full border border-accent/30 border-t-accent animate-spin-slow" />
        <div className="absolute inset-3 rounded-full border border-accent/20 border-b-accent/80 animate-[spin_9s_linear_infinite_reverse]" />
        <div className="w-7 h-7 rounded-full bg-accent shadow-[0_0_40px_rgb(var(--accent)/0.6)] animate-pulse-slow" />
      </div>

      <h2 className="font-display text-3xl sm:text-4xl text-ink max-w-xl leading-tight">
        {label}
      </h2>

      {quote && (
        <p className="mt-3 text-sm text-muted max-w-md leading-relaxed">
          {quote}
        </p>
      )}

      {waitWhile && steps && steps.length > 0 && (
        <ol className="relative mt-8 w-full max-w-sm space-y-2.5 text-left text-sm">
          {steps.map((step, i) => {
            const done = i < activeIndex;
            const active = i === activeIndex;
            return (
              <li
                key={step.label}
                className={`flex items-center gap-2.5 transition-colors ${
                  done
                    ? 'text-positive'
                    : active
                    ? 'text-ink'
                    : 'text-faint'
                }`}
              >
                {done ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : active ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="w-4 h-4 shrink-0 flex items-center justify-center" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  </span>
                )}
                <span>{step.label}</span>
                {active && <span className="sr-only">(in progress)</span>}
              </li>
            );
          })}
        </ol>
      )}

      {waitWhile && (
        <div className="relative mt-8 flex flex-col items-center gap-3">
          <span className="font-mono text-xs text-muted" aria-hidden="true">
            {mm}:{ss} elapsed · usually 30 seconds to 2 minutes
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2 rounded-full text-xs font-bold border border-ink/15 text-body hover:bg-ink/5 transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
};
