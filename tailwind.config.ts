import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
    './store/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0a0f',
        surface: '#12121a',
        surface2: '#1a1a26',
        border: '#2a2a3a',
        accent: '#3B7DD8',
        danger: '#E24B4A',
        success: '#1D9E75',
        warning: '#EF9F27',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(59, 125, 216, 0.2), 0 24px 80px rgba(59, 125, 216, 0.15)',
        'glow-danger': '0 0 0 1px rgba(226, 75, 74, 0.2), 0 24px 80px rgba(226, 75, 74, 0.15)',
        'glow-success': '0 0 0 1px rgba(29, 158, 117, 0.2), 0 24px 80px rgba(29, 158, 117, 0.15)',
        panel: '0 20px 50px rgba(0, 0, 0, 0.28)',
        'glass-panel': 'inset 0 1px 1px rgba(255, 255, 255, 0.05), 0 8px 32px rgba(0, 0, 0, 0.3)',
      },
      backgroundImage: {
        mesh:
          'radial-gradient(circle at 20% 20%, rgba(59, 125, 216, 0.15), transparent 35%), radial-gradient(circle at 80% 10%, rgba(29, 158, 117, 0.1), transparent 30%), radial-gradient(circle at 50% 80%, rgba(226, 75, 74, 0.1), transparent 40%)',
      },
    },
  },
  plugins: [],
};

export default config;
