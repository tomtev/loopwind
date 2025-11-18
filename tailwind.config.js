/** @type {import('tailwindcss').Config} */
export default {
  content: ['./_loopwind/templates/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#667eea',
        secondary: '#764ba2',
        accent: '#3b82f6',
        brand: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          500: '#0ea5e9',
          900: '#0c4a6e',
        },
      },
      spacing: {
        '72': '18rem',
        '84': '21rem',
        '96': '24rem',
      },
      fontSize: {
        'huge': ['10rem', { lineHeight: '1' }],
      },
    },
  },
  plugins: [],
};
