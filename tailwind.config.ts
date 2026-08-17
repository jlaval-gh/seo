import type { Config } from 'tailwindcss';

/**
 * Palette mirrors the thumbnail design system: a cold "metronome" side and a
 * warm "live trio" side. The dashboard leans on the warm accents so generated
 * assets and the tool that made them read as one brand.
 */
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0a0c10',
          900: '#11141b',
          800: '#181c26',
          700: '#232936',
          600: '#333b4d',
          500: '#4a5468',
        },
        cold: {
          400: '#8fa3bf',
          500: '#6b7f9e',
          600: '#4d5f7a',
        },
        warm: {
          200: '#ffe4b8',
          300: '#ffd08a',
          400: '#ffb454',
          500: '#f59027',
          600: '#d97316',
        },
        brass: '#e0a458',
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
