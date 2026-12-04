import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brandRed: '#CD1818',
        brandGreen: '#00C060',
        brandCream: '#FFFDD0',
        brandBlack: '#1A1A1A',
      },
      // --- NOVO: Configuração da Animação ---
      animation: {
        scroll: 'scroll 40s linear infinite',
        'bounce-in': 'bounce-in 0.35s ease-out',
      },
      keyframes: {
        'bounce-in': {
          '0%': { opacity: '0', transform: 'translateY(-12px) scale(0.95)' },
          '70%': { opacity: '1', transform: 'translateY(2px) scale(1.02)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        scroll: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(calc(-100% - 1rem))' },
        },
      },
    },
  },
  plugins: [],
};
export default config;