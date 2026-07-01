/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B1B2B',
        harbor: {
          DEFAULT: '#0E7C7B',
          dark: '#0A5C5B',
          light: '#E3F2F1',
        },
        signal: {
          DEFAULT: '#FF6B4A',
          dark: '#E5532F',
          light: '#FFE8E1',
        },
        mist: '#F4F7F7',
        // Role wayfinding colors used consistently across badges,
        // active nav states, and dashboard accents.
        role: {
          buyer: '#0E7C7B',
          buyerLight: '#E3F2F1',
          seller: '#E5532F',
          sellerLight: '#FFE8E1',
          driver: '#2B6CB0',
          driverLight: '#E5EEF8',
          admin: '#0B1B2B',
          adminLight: '#E7E9EC',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SF Mono', 'Cascadia Code', 'Roboto Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,27,43,0.06), 0 1px 12px rgba(11,27,43,0.04)',
        lift: '0 8px 24px rgba(11,27,43,0.10)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
