import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { Toast, dismissToast, subscribeToasts } from '../../services/toast';

const STYLES: Record<Toast['kind'], { icon: React.FC<{ className?: string }>; tone: string }> = {
  error: { icon: AlertCircle, tone: 'border-red-500/30 text-red-300 light:text-red-700' },
  success: { icon: CheckCircle2, tone: 'border-emerald-500/30 text-emerald-300 light:text-emerald-700' },
  info: { icon: Info, tone: 'border-[#B8A7FF]/30 text-[#D9D0FF] light:text-[#304B32]' }
};

export const Toaster: React.FC = () => {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => subscribeToasts(setItems), []);

  return (
    // Always mounted so screen readers pick up new messages; errors are announced assertively.
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] w-[min(92vw,420px)] space-y-2 pointer-events-none print:hidden">
      <div aria-live="polite" className="sr-only">
        {items.filter(t => t.kind !== 'error').map(t => t.message).join('. ')}
      </div>
      <div aria-live="assertive" className="sr-only">
        {items.filter(t => t.kind === 'error').map(t => t.message).join('. ')}
      </div>
      {items.map(t => {
        const { icon: Icon, tone } = STYLES[t.kind];
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border bg-[#0B0B0D]/95 light:bg-[#FFF9EE] shadow-2xl backdrop-blur-xl font-mono text-sm leading-relaxed animate-in fade-in slide-in-from-top-2 duration-200 ${tone}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.onClick();
                  dismissToast(t.id);
                }}
                className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 p-1 -m-1 rounded-full opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
