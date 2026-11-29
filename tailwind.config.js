/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        jarvis: {
          dark: '#070b14',
          card: '#0e1628',
          cardHover: '#131e36',
          border: '#1e293b',
          accent: '#00f2fe',
          blue: '#3b82f6',
          glow: 'rgba(0, 242, 254, 0.15)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
