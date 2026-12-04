/** Form styles and dates shared by the Money desk's panels. */
export const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-ink/15 text-sm text-ink focus:outline-none focus:border-brand';
export const labelClass = 'block text-xs font-semibold text-muted mb-1.5';
export const primaryButton =
  'px-4 py-2.5 rounded-xl bg-brand text-on-brand text-sm font-bold hover:bg-brand-hover disabled:opacity-50 transition-colors';
export const quietButton = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-muted hover:text-negative transition-colors';

export const shortDate = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
