import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F172A',
        muted: '#64748B',
        brand: '#1F4B99',
      },
      borderRadius: {
        lg: '0.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
