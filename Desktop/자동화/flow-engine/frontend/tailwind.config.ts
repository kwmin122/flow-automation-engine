import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        border: '#E8E4DF',
        primary: '#2C2C2C',
        secondary: '#8C8C8C',
        muted: '#AAAAAA',
        sage: '#7C9082',
        'sage-light': '#E8F5E9',
        orange: '#E8A87C',
        'orange-light': '#FFF3E0',
        purple: '#9B8EC4',
        'error-red': '#D32F2F',
        'error-light': '#FFEBEE',
        'success-green': '#6B8F71',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'sans-serif'],
        title: ['var(--font-fraunces)', 'Fraunces', 'serif'],
        body: ['var(--font-inter)', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
        badge: '12px',
        input: '10px',
      },
    },
  },
  plugins: [],
}
export default config
