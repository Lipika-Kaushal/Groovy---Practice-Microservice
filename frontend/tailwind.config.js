/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#302723',
        brand: '#cf4b43',
        lime: '#ffe2d9',
        muted: '#82766f',
      },
      boxShadow: {
        soft: '0 12px 40px rgba(127, 66, 50, 0.09)',
      },
    },
  },
  plugins: [],
}
