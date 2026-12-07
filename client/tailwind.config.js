/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#14281D',
          deep: '#0C1912',
          soft: '#1E3A2B',
        },
        ivory: {
          DEFAULT: '#F7F4EC',
          warm: '#EFEAE0',
          paper: '#FBF9F4',
        },
        charcoal: {
          DEFAULT: '#161917',
          obsidian: '#0C0F0D',
          muted: '#3A403C',
        },
        gold: {
          DEFAULT: '#C8A464',
          light: '#DFC38C',
          deep: '#9F7D43',
        },
        stone: {
          DEFAULT: '#D8D1C4',
          warm: '#C5BBAE',
        },
        wood: {
          DEFAULT: '#7C583B',
          warm: '#9B714E',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
