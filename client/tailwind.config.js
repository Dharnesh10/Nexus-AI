/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Nexus AI brand colors
        nexus: {
          50:  '#f0f4ff',
          100: '#e0eaff',
          200: '#c7d7fe',
          300: '#a5bbfc',
          400: '#8196f8',
          500: '#6272f3',
          600: '#4f55e7',
          700: '#4044cc',
          800: '#3538a5',
          900: '#303383',
          950: '#1e1f4d',
        },
        surface: {
          DEFAULT: '#0f0f13',
          50:  '#1a1a22',
          100: '#16161e',
          200: '#12121a',
          300: '#0f0f13',
        },
        border: {
          DEFAULT: '#2a2a38',
          light: '#3a3a50',
        }
      },
      fontFamily: {
        sans: ['DM Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Sora', 'DM Sans', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-in': 'slideIn 0.25s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'pulse-slow': 'pulse 3s infinite',
        'typing': 'typing 1.2s steps(3, end) infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideIn: { from: { opacity: '0', transform: 'translateX(-10px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        typing: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        },
        glow: {
          from: { boxShadow: '0 0 20px rgba(98, 114, 243, 0.3)' },
          to: { boxShadow: '0 0 40px rgba(98, 114, 243, 0.6)' }
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'nexus-gradient': 'linear-gradient(135deg, #6272f3 0%, #a78bfa 50%, #60a5fa 100%)',
        'shimmer-gradient': 'linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)',
      }
    }
  },
  plugins: []
};