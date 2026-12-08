/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#eef7f3',
          100: '#d5ebe1',
          200: '#add7c5',
          300: '#7abca2',
          400: '#499c7d',
          500: '#2a7f61',
          600: '#1c644c',
          700: '#164f3c',
          800: '#123e30',
          900: '#0b2b21',
          950: '#061a14',
        },
        crimson: {
          50: '#fdf2f3',
          100: '#fbe2e4',
          200: '#f8c9ce',
          300: '#f1a3ab',
          400: '#e76f7c',
          500: '#d94153',
          600: '#c3263a',
          700: '#a31b2d',
          800: '#881929',
          900: '#741927',
          950: '#400912',
        },
        champagne: {
          50: '#fbf8ed',
          100: '#f5eccf',
          200: '#ead69c',
          300: '#debc67',
          400: '#d4a341',
          500: '#c58b2b',
          600: '#a96d22',
          700: '#87501f',
          800: '#704120',
          900: '#5f3720',
        },
        cream: {
          50: '#fffefb',
          100: '#faf6ee',
          200: '#f3eadb',
          300: '#e7d8c0',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        festive: '0 20px 50px -15px rgba(11, 43, 33, 0.18)',
        gold: '0 10px 30px -10px rgba(212, 163, 65, 0.35)',
      },
    },
  },
  plugins: [],
};
