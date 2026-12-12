/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eef3fb', 100: '#d9e4f5', 600: '#1e3a6e', 700: '#17305c', 800: '#112448', 900: '#0b1a35' },
        income: { 50: '#ecfdf3', 600: '#16a34a', 700: '#15803d' },
        expense: { 50: '#fef2f2', 600: '#dc2626', 700: '#b91c1c' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
}
