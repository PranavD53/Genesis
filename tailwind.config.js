import plugin from 'tailwindcss/plugin';
import { fonts, motion, palette, rgbChannels, themes } from './src/design-system/tokens.ts';

// Theme colours are CSS variables written from the design tokens (one set per theme), so one class
// serves both themes and opacity modifiers like bg-brand/10 still work.
const token = name => `rgb(var(--${name}) / <alpha-value>)`;
const themeVariables = colors =>
  Object.fromEntries(Object.entries(colors).map(([name, hex]) => [`--${name}`, rgbChannels(hex)]));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        sand: token('sand'),
        ink: token('ink'),
        body: token('body'),
        muted: token('muted'),
        faint: token('faint'),
        brand: {
          DEFAULT: token('brand'),
          hover: token('brand-hover'),
        },
        'on-brand': token('on-brand'),
        accent: token('accent'),
        mark: token('mark'),
        positive: token('positive'),
        negative: token('negative'),
        caution: token('caution'),
        severity: {
          medium: token('sev-medium'),
          high: token('sev-high'),
          critical: token('sev-critical'),
        },
        // The fixed riso palette, the same in both themes: for art-directed surfaces only
        // (the landing's print stage, the library's books, dialog overlays).
        ...palette,
      },
      fontFamily: fonts,
      // Riso cards: soft-cornered paper (12 / 20 / 24px), pills for chips and buttons.
      borderRadius: {
        lg: '0.625rem',
        xl: '0.75rem',
        '2xl': '1.25rem',
        '3xl': '1.5rem',
      },
      // Shadows are a print offset: a flat, hard-edged second impression, never a blur.
      boxShadow: {
        sm: '2px 2px 0 0 rgb(26 26 34 / 0.14)',
        DEFAULT: '3px 3px 0 0 rgb(26 26 34 / 0.14)',
        md: '4px 4px 0 0 rgb(26 26 34 / 0.14)',
        lg: '6px 6px 0 0 rgb(26 26 34 / 0.14)',
        xl: '8px 8px 0 0 rgb(26 26 34 / 0.16)',
        '2xl': '12px 12px 0 0 rgb(26 26 34 / 0.18)',
      },
      transitionTimingFunction: {
        out: `cubic-bezier(${motion.ease.join(', ')})`,
      },
      zIndex: {
        stage: '1',
        content: '2',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 20s linear infinite',
      }
    },
  },
  plugins: [
    plugin(function({ addBase, addVariant }) {
      addVariant('light', '&:where(.light, .light *)');
      addBase({
        ':root, .light': { 'color-scheme': 'light', ...themeVariables(themes.light) },
        '.dark': { 'color-scheme': 'dark', ...themeVariables(themes.dark) },
      });
    })
  ],
}
