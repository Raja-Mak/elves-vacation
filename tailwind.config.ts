import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FDFBF5',
        parchment: '#F6F1E5',
        surface: '#FFFFFF',
        sand: '#E6DCC8',
        cranberry: {
          DEFAULT: '#8B1E24',
          hover: '#6E161B',
          soft: '#F9ECED',
        },
        evergreen: {
          DEFAULT: '#14452F',
          hover: '#0E3121',
          soft: '#EAF2EE',
        },
        gold: {
          DEFAULT: '#C59B27',
          dark: '#9E7A19',
          soft: '#FBF5E3',
        },
        ink: '#26211C',
        muted: '#6B6054',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 2px 12px -2px rgba(38, 33, 28, 0.06), 0 1px 3px rgba(38, 33, 28, 0.04)',
        'warm-md': '0 8px 24px -6px rgba(38, 33, 28, 0.09), 0 2px 6px rgba(38, 33, 28, 0.04)',
        'warm-lg': '0 16px 40px -10px rgba(38, 33, 28, 0.14), 0 4px 12px rgba(38, 33, 28, 0.05)',
      },
      borderRadius: {
        '2xl': '1rem',
      },
      keyframes: {
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'modal-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'toast-in': 'toast-in 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
        'modal-in': 'modal-in 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fade-in 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
