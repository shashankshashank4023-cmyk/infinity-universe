/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['Syne', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        orbitron: ['Syne', '"Plus Jakarta Sans"', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        infinity: {
          bg: '#050507',
          surface: '#0C0D12',
          elevated: '#151720',
          gold: '#E8B85D',
          champagne: '#F5D06B',
          ember: '#E86A42',
          bronze: '#D98A6C',
          ink: '#FAF7F0',
          muted: '#A39F96',
          emerald: '#38D399',
        },
      },
    },
  },
  plugins: [],
};
