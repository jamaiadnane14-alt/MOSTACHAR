/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['Inter', 'var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif:   ['Playfair Display', 'Georgia', 'serif'],
        display: ['var(--font-display)'],
        body:    ['var(--font-body)'],
        arabic:  ['var(--font-arabic)'],
        mono:    ['var(--font-mono)'],
      },
      colors: {
        /* ── AL MOUSTACHAAR design system ── */
        navy:   { DEFAULT: '#1a2744', deep: '#0f1a30', mid: '#253a5e' },
        gold:   { DEFAULT: '#c9a84c', light: '#e4cf8e', pale: '#f5ecce', dark: '#a88632' },
        marble: { white: '#f4f0ea', grey: '#e8e2d8', vein: '#d4ccc0' },
        /* keep legacy tokens for other pages */
        'deep-midnight': { DEFAULT: '#0D1B3E', 50: '#1A2E6E', 100: '#152560', 200: '#0f1c4d' },
        'gilded-aurum':  { DEFAULT: '#C9A84C', light: '#D4B96A', dim: 'rgba(201,168,76,0.12)', border: 'rgba(201,168,76,0.30)' },
        'ivory-cream':   { DEFAULT: '#FAF7EE', 50: '#F5F0E4', 100: '#EDE4CC' },
        'slate-grey':    { DEFAULT: '#4A5568', light: '#718096', dark: '#2D3748' },
        'desert-sand':   { DEFAULT: '#C8B89A', light: '#D4C9B0', dark: '#A89478' },
        accent: { DEFAULT: '#C9A84C', light: '#D4B96A', dark: '#A8893C' },
        green:  { DEFAULT: '#10B981', light: '#34D399', dark: '#059669' },
        orange: { DEFAULT: '#F97316', light: '#FB923C', dark: '#EA580C' },
        glass:  { DEFAULT: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.10)', strong: 'rgba(255,255,255,0.08)' },
        /* Deep Space palette */
        space:  { DEFAULT: '#080c14', card: '#0d1120', surface: '#111827' },
      },
      backgroundImage: {
        'mesh-light': 'radial-gradient(ellipse at 20% 50%, rgba(37,99,235,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(16,185,129,0.05) 0%, transparent 50%), radial-gradient(ellipse at 50% 80%, rgba(249,115,22,0.04) 0%, transparent 50%)',
        'moroccan-header': "repeating-linear-gradient(90deg, rgba(201,168,76,0.5) 0px, rgba(201,168,76,0.5) 1px, transparent 1px, transparent 20px), repeating-linear-gradient(0deg, rgba(201,168,76,0.3) 0px, rgba(201,168,76,0.3) 1px, transparent 1px, transparent 20px)",
        'gold-fade': 'linear-gradient(90deg, transparent 0%, rgba(201,168,76,0.4) 25%, rgba(201,168,76,0.6) 50%, rgba(201,168,76,0.4) 75%, transparent 100%)',
      },
      animation: {
        'fade-up':      'fadeUp 0.5s ease forwards',
        'fade-in':      'fadeIn 0.3s ease forwards',
        'pulse-gold':   'pulseGold 2s ease-in-out infinite',
        'spin-slow':    'spin 8s linear infinite',
        'shimmer':      'shimmer 2s linear infinite',
        'scale-float':  'scaleFloat 4s ease-in-out infinite',
        'marble-drift': 'marbleDrift 30s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeUp:       { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        fadeIn:       { from: { opacity: 0 }, to: { opacity: 1 } },
        pulseGold:    { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
        shimmer:      { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
        scaleFloat:   { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        marbleDrift:  { from: { transform: 'translate(0,0) rotate(0deg)' }, to: { transform: 'translate(30px,20px) rotate(1deg)' } },
      },
      backdropBlur: { xs: '2px' },
    },
  },
  plugins: [],
}
