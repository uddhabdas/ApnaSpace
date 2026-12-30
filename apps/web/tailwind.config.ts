import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
      },
      colors: {
        ink: {
          DEFAULT: 'var(--color-text)',
          secondary: 'var(--color-text-muted)',
          muted: 'var(--color-text-muted)',
          light: 'var(--color-text-light)',
        },
        muted: 'var(--color-text-muted)',
        surface: {
          DEFAULT: 'var(--color-background)',
          soft: 'var(--color-sand)',
          card: 'var(--color-surface)',
          border: 'var(--color-border)',
        },
        sand: '#F0EBE3',
        peach: '#F3E3CA',
        window: '#F5CB80',
        ivory: '#FAF8F4',
        brand: {
          DEFAULT: 'var(--color-brand)',
          dark: 'var(--color-brand-dark)',
          light: 'var(--color-brand-light)',
          50: '#EDF3FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#3B82F6',
          500: '#2152E0',
          600: '#1942BD',
          700: '#1E40AF',
          800: '#111A2E',
          900: '#0A101F',
        },
        navy: {
          DEFAULT: 'var(--color-navy)',
          800: '#111A2E',
          900: 'var(--color-navy-dark)',
          950: '#060A14',
        },
        accent: {
          DEFAULT: '#8A4B00',
          light: '#FFF4E0',
          dark: '#6D3B00',
        },
        status: {
          available: 'var(--color-success)',
          occupied: 'var(--color-info)',
          maintenance: 'var(--color-warning)',
          overdue: 'var(--color-danger)',
          notice: 'var(--color-notice)',
        },
      },
      borderRadius: {
        xl: 'var(--radius-button)',
        '2xl': 'var(--radius-card)',
        '3xl': '1.25rem',
        '4xl': '1.75rem',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(16, 27, 53, 0.05)',
        card: '0 1px 2px 0 rgba(16, 27, 53, 0.06), 0 4px 16px 0 rgba(16, 27, 53, 0.05)',
        'card-hover': '0 2px 4px 0 rgba(16, 27, 53, 0.06), 0 12px 32px 0 rgba(16, 27, 53, 0.12)',
        float: '0 24px 64px -8px rgba(16, 27, 53, 0.18), 0 8px 24px -4px rgba(16, 27, 53, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
