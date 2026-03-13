/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    screens: {
      'xs': '480px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      animation: {
        'float-slow': 'float 6s ease-in-out infinite',
        'float-medium': 'float 4s ease-in-out infinite',
        'float-fast': 'float 3s ease-in-out infinite',
        'bounce-slow': 'bounce 3s infinite',
        'pulse-slow': 'pulse 4s infinite',
        'move-across': 'moveAcross 15s linear infinite',
        'move-diagonal': 'moveDiagonal 12s ease-in-out infinite',
        'move-vertical': 'moveVertical 10s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        moveAcross: {
          '0%': { transform: 'translateX(-100%) translateY(0px)' },
          '50%': { transform: 'translateX(50vw) translateY(-30px)' },
          '100%': { transform: 'translateX(100vw) translateY(0px)' },
        },
        moveDiagonal: {
          '0%': { transform: 'translateX(-50px) translateY(100vh)' },
          '50%': { transform: 'translateX(50vw) translateY(50vh)' },
          '100%': { transform: 'translateX(100vw) translateY(-50px)' },
        },
        moveVertical: {
          '0%': { transform: 'translateY(100vh) translateX(20vw)' },
          '50%': { transform: 'translateY(50vh) translateX(30vw)' },
          '100%': { transform: 'translateY(-100px) translateX(40vw)' },
        }
      }
    },
  },
  plugins: [],
};
