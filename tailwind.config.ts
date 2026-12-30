import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1e3a5f',
        navyDark: '#152a46',
        gold: '#b17a3e',
        ink: '#211c14',
        paper: '#f4f1ea',
        good: '#3f7d4f',
        goodBg: '#e3efe3',
        warn: '#b4802a',
        warnBg: '#fbead2',
        danger: '#a73f39',
        dangerBg: '#f6e1df',
        info: '#2f6fa8',
        infoBg: '#e1ecf5',
      },
      fontFamily: {
        sans: ['var(--font-be-vietnam)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
