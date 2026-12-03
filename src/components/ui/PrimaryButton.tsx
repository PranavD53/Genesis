import React from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  /** Shows the trailing arrow (default true). */
  arrow?: boolean;
}

/** The full-width call-to-action button used in dialogs and forms. */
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
    className={`w-full min-h-[44px] py-3.5 rounded-full text-sm font-mono font-bold tracking-wider uppercase bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 ${className}`}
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
