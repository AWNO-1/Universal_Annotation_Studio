/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0c12',
        surface: '#121622',
        border: '#1f2638',
      }
    },
  },
  plugins: [],
}
