/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#e6f1fb',
          100: '#b5d4f4',
          200: '#85b7eb',
          300: '#5599e1',
          400: '#378add',
          500: '#185fa5',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#0c447c',
          900: '#042c53',
        },
        navy: {
          50:  '#e8ecf4',
          100: '#c2cce3',
          200: '#9aacd2',
          300: '#6e88be',
          400: '#4d6dae',
          500: '#0d1f3c',
          600: '#0a1628',
          700: '#081221',
          800: '#060e1a',
          900: '#030812',
        },
        accent: '#60a5fa',
      },
      fontFamily: {
        arabic: ['Cairo', 'Tajawal', 'Changa', 'sans-serif'],
      },
      backgroundImage: {
        'navy-gradient': 'linear-gradient(135deg, #0a1628 0%, #0d1f3c 40%, #102a4c 70%, #1a1040 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
      },
    },
  },
  plugins: [],
}