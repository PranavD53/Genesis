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
      className="fixed inset-0 z-50 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] flex flex-col items-center justify-center p-6 text-center transition-opacity duration-300"
    >
      {/* Background Soft Glow */}
      <div className="absolute w-[300px] h-[300px] bg-[#B8A7FF]/10 dark:bg-[#B8A7FF]/10 light:bg-[#FACC15]/20 rounded-full blur-[100px] pointer-events-none" />

      {/* Fast Pulsing Engine Core Indicator */}
      <div className="relative mb-6 w-14 h-14 flex items-center justify-center" aria-hidden="true">
        <div className="absolute inset-0 rounded-full border border-[#B8A7FF]/40 dark:border-[#B8A7FF]/40 light:border-[#65A30D]/40 animate-spin-slow" />
        <div className="w-4 h-4 rounded-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#65A30D] animate-ping" />
      </div>

      {/* Short AI Status Line */}
      <h2 className="text-sm font-mono font-medium uppercase tracking-widest text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#1C3B2B]">
        {label}
      </h2>

      {quote && (
        <p className="mt-3 text-xs font-mono text-[#A7A7AD] max-w-md leading-relaxed">
          {quote}
        </p>
      )}

      {waitWhile && steps && steps.length > 0 && (
        <ol className="relative mt-8 w-full max-w-sm space-y-2.5 text-left font-mono text-sm">
          {steps.map((step, i) => {
            const done = i < activeIndex;
            const active = i === activeIndex;
            return (
              <li
                key={step.label}
                className={`flex items-center gap-2.5 transition-colors ${
                  done
                    ? 'text-emerald-300 light:text-emerald-700'
                    : active
                    ? 'text-[#F5F5F5] light:text-[#1C3B2B]'
                    : 'text-[#74747B] light:text-[#7D9270]'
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
        <div className="relative mt-8 flex flex-col items-center gap-3 font-mono">
          <span className="text-xs text-[#A7A7AD] light:text-[#58724A]" aria-hidden="true">
            {mm}:{ss} elapsed · usually 30 seconds to 2 minutes
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider border border-white/15 light:border-[#E6D9C4] text-[#D1D1D6] light:text-[#304B32] hover:bg-white/5 light:hover:bg-black/5 transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
};
