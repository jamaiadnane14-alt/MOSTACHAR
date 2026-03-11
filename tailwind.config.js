/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        body:    ['var(--font-body)'],
        arabic:  ['var(--font-arabic)'],
        mono:    ['var(--font-mono)'],
      },
      colors: {
        accent: { DEFAULT: '#2563EB', light: '#3B82F6', dark: '#1D4ED8' },
        green:  { DEFAULT: '#10B981', light: '#34D399', dark: '#059669' },
        orange: { DEFAULT: '#F97316', light: '#FB923C', dark: '#EA580C' },
        glass:  { DEFAULT: 'rgba(255,255,255,0.60)', border: 'rgba(15,23,42,0.08)', strong: 'rgba(255,255,255,0.85)' },
      },
      backgroundImage: {
        'mesh-light': 'radial-gradient(ellipse at 20% 50%, rgba(37,99,235,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(16,185,129,0.05) 0%, transparent 50%), radial-gradient(ellipse at 50% 80%, rgba(249,115,22,0.04) 0%, transparent 50%)',
      },
      animation: {
        'fade-up':    'fadeUp 0.5s ease forwards',
        'fade-in':    'fadeIn 0.3s ease forwards',
        'pulse-gold': 'pulseGold 2s ease-in-out infinite',
        'spin-slow':  'spin 8s linear infinite',
        'shimmer':    'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeUp:     { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        fadeIn:     { from: { opacity: 0 }, to: { opacity: 1 } },
        pulseGold:  { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
        shimmer:    { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
      },
      backdropBlur: { xs: '2px' },
    },
  },
  plugins: [],
}
