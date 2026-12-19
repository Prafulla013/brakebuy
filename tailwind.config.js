export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FFF1E6',
        surface: '#FFFBF7',
        line: '#F1D9C6',
        ink: '#2B3440',
        brand: { DEFAULT: '#B9501F', dark: '#9A3F14' },
        peach: { 100: '#FFEADB', 200: '#FFD9BF', 300: '#FFC09A', 400: '#F7A072' },
        saved: '#2E9E6B',
        alarm: '#D64545',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Hanken Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
