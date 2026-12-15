/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        civic: {
          50: '#EEF3F8',
          100: '#D8E3EE',
          200: '#B2C7DD',
          500: '#2A5C92',
          700: '#163F70',
          800: '#0F2D52',
          900: '#0B1F3A',
          950: '#071426',
        },
        saffron: {
          50: '#FFF4EC',
          100: '#FFE4D1',
          500: '#EA6B20',
          600: '#D95D16',
          700: '#B84B0E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 45, 82, 0.05), 0 1px 3px rgba(15, 45, 82, 0.04)',
        elevated: '0 8px 24px -6px rgba(15, 45, 82, 0.12), 0 2px 6px rgba(15, 45, 82, 0.05)',
      },
    },
  },
  plugins: [],
};
