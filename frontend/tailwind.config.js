/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fef3f2',
          100: '#fee4e2',
          200: '#fecdd3',
          300: '#fda4af',
          400: '#fb7185',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
          800: '#9f1239',
          900: '#881337',
        },
        // NOTE: The UI uses `dark-*` utility classes heavily (originally dark theme).
        // We remap `dark` to a light-theme scale so existing classes still work.
        // These values are tuned for *higher contrast* (darker text/icons) on white surfaces.
        dark: {
          50: '#020617',   // deepest text
          100: '#0f172a',  // primary text
          200: '#1e293b',  // secondary text (darker)
          300: '#334155',  // muted text (darker)
          400: '#475569',  // UI muted/icons
          500: '#64748b',  // subtle text
          600: '#cbd5e1',  // borders
          700: '#e2e8f0',  // subtle borders
          800: '#f1f5f9',  // surfaces
          900: '#f8fafc',  // elevated surfaces
          950: '#ffffff',  // page background
        }
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
      keyframes: {
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
      }
    },
  },
  plugins: [],
}
