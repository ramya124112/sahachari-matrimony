/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fff0f3',
          100: '#ffe1e6',
          200: '#ffb4b9',
          300: '#ff8388',
          400: '#ff4d5a',
          500: '#ff1a2a',
          600: '#ff0018',
          700: '#cc0013',
          800: '#99000e',
          900: '#660009',
        },
        secondary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        accent: {
          50: '#fefdf9',
          100: '#fef9e7',
          200: '#fdf1c4',
          300: '#fee99f',
          400: '#fee06f',
          500: '#ffc927',
          600: '#e6b023',
          700: '#997318',
          800: '#66460e',
          900: '#331900',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}