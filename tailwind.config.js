/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Pretendard', 'Noto Sans KR', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { red: '#D92323', yellow: '#FFC928', dark: '#27251F' },
        navy: { DEFAULT: '#1B2A4A', light: '#2E4374' },
      },
    },
  },
  plugins: [],
};
