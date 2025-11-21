// tailwind.config.js
import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        primary: {
          DEFAULT: '#00A9FF', // El azul vibrante original
          light: '#38bdf8',   // Un azul cielo más claro
          dark: '#0087CC',    // Un azul más oscuro y profundo
        },
        secondary: '#64748b', // Slate 500
        
        background: {
          light: '#f8fafc', // Slate 50
          dark: '#0f172a',  // Slate 900
        },
        surface: {
          light: '#ffffff', // White
          dark: '#1e293b',  // Slate 800
        },
        text: {
          light: '#0f172a',  // Slate 900
          dark: '#e2e8f0',  // Slate 200
          muted: {
            light: '#64748b', // Slate 500
            dark: '#94a3b8',  // Slate 400
          }
        },
        
        // Colores de estado que combinan bien con el azul
        success: '#10b981', // Esmeralda
        warning: '#f59e0b', // Ámbar
        danger: '#ef4444',  // Rojo
        
        border: {
          light: '#e2e8f0', // Slate 200
          dark: '#334155',  // Slate 700
        }
      },
      backgroundImage: {
        'grid-pattern-dark': "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='32' height='32' fill='none' stroke='%231e293b'%3e%3cpath d='M0 .5H31.5V32'/%3e%3c/svg%3e\")",
        'grid-pattern-light': "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='32' height='32' fill='none' stroke='%23e2e8f0'%3e%3cpath d='M0 .5H31.5V32'/%3e%3c/svg%3e\")",
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        aurora: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'float-slow': 'float 6s ease-in-out infinite',
        aurora: 'aurora 20s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
