import type { Config } from 'tailwindcss';

const config: Config = {
  // @aura/ui vive fora de apps/web: sem este caminho, as classes usadas só lá não entram no CSS.
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-manrope)'],
        serif: ['var(--font-cormorant)'],
      },
    },
  },
  plugins: [],
};

export default config;
