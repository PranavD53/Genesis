import React, { useId } from 'react';

type IconType = React.FC<{ className?: string }>;

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: React.ReactNode;
  icon?: IconType;
  /** Shows a red border and links `error` (if given) to the input for screen readers. */
  invalid?: boolean;
  error?: string;
  hint?: React.ReactNode;
  /** Large centred digits, for one-time codes. */
  variant?: 'default' | 'code';
  compact?: boolean;
}

/**
 * Labelled input used across forms. The label is always linked to the input, and the text is
 * 16px on phones so iOS doesn't zoom in when the field is focused.
 */
export const TextField: React.FC<TextFieldProps> = ({
  label,
  icon: Icon,
  invalid,
  error,
  hint,
  variant = 'default',
  compact,
  id,
  className = '',
  ...input
}) => {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy = [invalid && error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  const border = invalid
    ? 'border-red-500/60'
    : variant === 'code'
    ? 'border-[#B8A7FF]/40 light:border-[#D6AA35]/60'
    : 'border-white/15 light:border-[#E6D9C4]';
  const sizing =
    variant === 'code'
      ? 'py-3 text-xl tracking-[0.4em] text-center font-bold focus:ring-2 focus:ring-[#B8A7FF]/30'
      : `${compact ? 'py-2' : 'py-2.5'} text-base sm:text-sm`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="text-xs uppercase tracking-wider text-[#A7A7AD] light:text-[#7D9270] block font-bold">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
              variant === 'code' ? 'text-[#B8A7FF] light:text-[#D6AA35]' : 'text-[#74747B]'
            }`}
          />
        )}
        <input
          id={inputId}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`w-full bg-[#050505] light:bg-[#FFFFFF] border ${border} rounded-xl ${Icon ? 'pl-10' : 'pl-4'} pr-4 ${sizing} text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF] ${className}`}
          {...input}
        />
      </div>
      {invalid && error && (
        <p id={errorId} className="text-xs text-red-400">
          {error}
        </p>
      )}
      {hint && (
        <div id={hintId} className="text-xs text-[#A7A7AD] light:text-[#7D9270]">
          {hint}
        </div>
      )}
    </div>
  );
};
