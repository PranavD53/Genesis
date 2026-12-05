import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { Toast, dismissToast, subscribeToasts } from '../../services/toast';
import { transitions } from '../../design-system/tokens';

const STYLES: Record<Toast['kind'], { icon: React.FC<{ className?: string }>; tone: string; bar: string }> = {
  error: { icon: AlertCircle, tone: 'text-negative', bar: 'border-l-negative' },
  success: { icon: CheckCircle2, tone: 'text-positive', bar: 'border-l-positive' },
  info: { icon: Info, tone: 'text-brand', bar: 'border-l-brand' }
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
        const { icon: Icon, tone, bar } = STYLES[t.kind];
        return (
          // Enters only: a dismissed toast leaves at once, so focus never rests on a vanishing button.
          <motion.div
            key={t.id}
            layout
            initial={transitions.popover.initial}
            animate={transitions.popover.animate}
            transition={transitions.popover.transition}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border border-ink/10 border-l-2 bg-surface shadow-xl shadow-ink/10 text-sm leading-relaxed text-ink ${bar}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${tone}`} />
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.onClick();
                  dismissToast(t.id);
                }}
                className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-ink/10 hover:bg-ink/20"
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
          </motion.div>
        );
      })}
    </div>
  );
};
