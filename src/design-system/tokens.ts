/**
 * Genesis design tokens: the one place the brand's colours, type, shape and motion are defined.
 *
 * - tailwind.config.js turns `themes` into CSS variables (one set per theme) and utility classes
 *   such as `bg-canvas` or `text-brand`, so components never hard-code a colour.
 * - Surfaces are flat paper: index.css adds the grain and the misregistered display type.
 * - Scroll and interface animations import `motion` directly.
 */

/**
 * The brand palette: two riso inks (blue and orange) and a highlighter lime, printed on cream paper.
 * Theme-independent: for art-directed surfaces such as the landing's print stage or the library's books.
 * The older keys (porcelain to apricot) stay for the pre-riso landing files, which are no longer shown.
 */
export const palette = {
  cream: '#EFE6D6',
  paper: '#F7F1E6',
  coal: '#1A1A22',
  blue: '#2B2F8F',
  orange: '#FF5A36',
  lime: '#B6FF2E',
  porcelain: '#F4F0E8',
  sandstone: '#D8C9B2',
  amber: '#B47B43',
  forest: '#263C35',
  charcoal: '#272622',
  apricot: '#E6A56D',
  white: '#FFFFFF'
} as const;

/**
 * What each colour is for, per theme. Every text colour (ink, body, muted, faint, brand, the status
 * colours) meets WCAG AA, 4.5:1, on both canvas and surface. `accent` is for large type, icons and
 * fills only in the light theme: the deeper orange reaches 3.7:1, enough for those but not for small text.
 * Pure riso orange (palette.orange) is a fill only, with ink on top (5.6:1).
 */
export const themes = {
  light: {
    canvas: palette.cream,
    surface: palette.paper,
    sand: '#E3D8C4',
    ink: palette.coal,
    body: '#33333D',
    muted: '#4F4E58',
    faint: '#615F69',
    brand: palette.blue,
    'brand-hover': '#21246F',
    'on-brand': palette.paper,
    accent: '#D63C17',
    mark: palette.lime,
    positive: '#1F6B3A',
    negative: '#B42318',
    caution: '#8A5A00',
    // Risk severity: one red, light to dark (an ordinal ramp).
    'sev-medium': '#E8897A',
    'sev-high': '#C9402F',
    'sev-critical': '#951C15'
  },
  dark: {
    canvas: '#15151B',
    surface: '#1E1E27',
    sand: '#33333F',
    ink: palette.paper,
    body: '#E3DBCC',
    muted: '#B9B2A5',
    faint: '#A39D91',
    brand: '#FF6A47',
    'brand-hover': '#FF8466',
    'on-brand': '#15151B',
    accent: palette.lime,
    mark: '#3B3F9F',
    positive: '#7CCB93',
    negative: '#FF8A80',
    caution: '#E8B54A',
    'sev-medium': '#9A3A2F',
    'sev-high': '#D4584C',
    'sev-critical': '#FB958C'
  }
} as const;

export type ThemeColor = keyof typeof themes.light;

/**
 * Bricolage Grotesque for headlines and reading (display weight set in index.css), Fraunces italic for
 * the odd accented word, Space Mono for labels and figures.
 */
export const fonts = {
  display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
  sans: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
  serif: ['Fraunces', 'Georgia', 'serif'],
  mono: ['"Space Mono"', 'ui-monospace', 'monospace']
};

/** Motion timings shared by Motion (UI), GSAP (scroll) and CSS. Seconds. */
export const motion = {
  duration: { fast: 0.15, base: 0.24, slow: 0.48, scene: 1.1 },
  /** A soft, decisive ease-out: quick start, long settle. */
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
  gsapEase: 'power3.out'
};

/** Ready-made Motion props for the interface's recurring entrances (spread onto a motion element). */
export const transitions = {
  /** Menus and popovers: a short drop from their button. */
  popover: {
    initial: { opacity: 0, y: -6, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -4, scale: 0.98 },
    transition: { duration: motion.duration.fast, ease: motion.ease }
  },
  /** The dimmed page behind a dialog. */
  overlay: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: motion.duration.base }
  },
  /** Dialog panels and new content: rise into place. */
  rise: {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: motion.duration.slow, ease: motion.ease }
  }
};

/** "#F4F0E8" -> "244 240 232", the form Tailwind's opacity modifiers (bg-brand/10) need. */
export const rgbChannels = (hex: string) =>
  [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(' ');
