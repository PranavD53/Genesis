import plugin from 'tailwindcss/plugin';

// Theme colours are CSS variables (see src/index.css), so one class serves both themes
// and opacity modifiers like bg-brand/10 still work.
const token = name => `rgb(var(--${name}) / <alpha-value>)`;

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
        ink: token('ink'),
        body: token('body'),
        muted: token('muted'),
        faint: token('faint'),
        brand: {
          DEFAULT: token('brand'),
          hover: token('brand-hover'),
        },
        'on-brand': token('on-brand'),
        mark: token('mark'),
        positive: token('positive'),
        negative: token('negative'),
        caution: token('caution'),
        severity: {
          medium: token('sev-medium'),
          high: token('sev-high'),
          critical: token('sev-critical'),
        },
      },
      fontFamily: {
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
        display: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 20s linear infinite',
      }
    },
  },
  plugins: [
    plugin(function({ addVariant }) {
      addVariant('light', '&:where(.light, .light *)');
    })
  ],
}
