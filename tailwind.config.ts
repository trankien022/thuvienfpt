import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        blue: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          300: '#93C5FD',
          200: '#BFDBFE',
        },
        slate: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        emerald: {
          50: '#ECFDF5',
          200: '#A7F3D0',
          600: '#059669',
        },
        amber: {
          50: '#FFFBEB',
          200: '#FDE68A',
          600: '#D97706',
        },
        red: {
          50: '#FEF2F2',
          200: '#FECACA',
          600: '#DC2626',
          700: '#B91C1C',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        'display': ['36px', { lineHeight: '44px', fontWeight: '700', letterSpacing: '-0.01em' }],
        'h1': ['30px', { lineHeight: '38px', fontWeight: '700', letterSpacing: '-0.01em' }],
        'h2': ['24px', { lineHeight: '32px', fontWeight: '600', letterSpacing: '-0.01em' }],
        'h3': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'h4': ['18px', { lineHeight: '26px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '26px' }],
        'body': ['14px', { lineHeight: '22px' }],
        'caption': ['12px', { lineHeight: '18px' }],
      },
      borderRadius: {
        'sm': '6px',
        'md': '8px',
        'lg': '10px',
        'xl': '12px',
        '2xl': '14px',
        '3xl': '18px',
      },
      spacing: {
        '18': '4.5rem',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)',
        'card-2': '0 4px 12px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.03)',
        'card-hover': '0 8px 25px rgba(37,99,235,0.08), 0 4px 10px rgba(0,0,0,0.04)',
        'dropdown': '0 10px 40px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04)',
        'modal': '0 20px 60px rgba(0,0,0,0.12), 0 8px 20px rgba(0,0,0,0.06)',
        'btn-primary': '0 1px 3px rgba(37,99,235,0.2)',
        'btn-primary-hover': '0 4px 12px rgba(37,99,235,0.3)',
        'btn-danger': '0 1px 3px rgba(220,38,38,0.2)',
        'btn-danger-hover': '0 4px 12px rgba(220,38,38,0.3)',
        'focus-blue': '0 0 0 3px rgba(37,99,235,0.1)',
      },
      transitionTimingFunction: {
        'std': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      maxWidth: {
        'container': '1280px',
      },
      keyframes: {
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'slide-in-right': 'slide-in-right 300ms ease-out',
        'fade-in': 'fade-in 200ms ease',
        'scale-in': 'scale-in 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
