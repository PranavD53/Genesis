import React from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  /** Shows the trailing arrow (default true). */
  arrow?: boolean;
}

/** The full-width call-to-action button used in dialogs and forms: a blue pill on an orange offset. */
export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  loading,
  arrow = true,
  children,
  className = '',
  disabled,
  type = 'submit',
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={`riso-press w-full min-h-[44px] py-3.5 rounded-full border-2 border-ink text-sm font-bold bg-brand text-on-brand hover:bg-brand-hover flex items-center justify-center gap-2 disabled:opacity-50 ${className}`}
    {...rest}
  >
    {loading ? (
      <>
        <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
        <span className="sr-only">Working…</span>
      </>
    ) : (
      <>
        <span>{children}</span>
        {arrow && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
      </>
    )}
  </button>
);
