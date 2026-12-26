/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      screens: {
        xs: '380px',
      },
      colors: {
        alabaster: '#F7F8F5',
        surface: '#FFFFFF',
        border: '#E3E5DF',
        agro: {
          DEFAULT: '#0E522B',
          50: '#EDF7F1',
          100: '#D4EDE0',
          600: '#146B39',
          700: '#0E522B',
          800: '#0A3E20',
          900: '#072C16',
        },
        limeleaf: {
          DEFAULT: '#8DC63F',
          100: '#EFF8DF',
          400: '#A3D65C',
          500: '#8DC63F',
          600: '#76AD2B',
          700: '#5A891C',
        },
        burgundy: {
          DEFAULT: '#6E1416',
          700: '#581012',
        },
        terracotta: {
          DEFAULT: '#C84B11',
          50: '#FDF3EE',
          100: '#FBE0D3',
          600: '#C84B11',
          700: '#A83B09',
          800: '#882E06',
        },
        wheat: {
          DEFAULT: '#E08E1B',
          50: '#FFF9EB',
          100: '#FDECC8',
          400: '#F59E0B',
          500: '#E08E1B',
          600: '#D97706',
          700: '#B45309',
        },
        earth: {
          DEFAULT: '#1D241E',
          light: '#2D382E',
          muted: '#5E6B5F',
        },
        forest: {
          DEFAULT: '#0E522B',
          50: '#EDF7F1',
          100: '#D4EDE0',
          600: '#146B39',
          700: '#0E522B',
          800: '#0A3E20',
          900: '#072C16',
        },
        charcoal: '#1D241E',
        ink: '#141714',
        slate: {
          body: '#515A52',
        },
        semantic: {
          success: '#0E522B',
          warning: '#D97706',
          error: '#B91C1C',
        },
      },
      fontFamily: {
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 4px 16px rgba(14, 42, 24, 0.05)',
        'card-hover': '0 12px 28px rgba(14, 42, 24, 0.11)',
      },
    },
  },
  plugins: [],
};
