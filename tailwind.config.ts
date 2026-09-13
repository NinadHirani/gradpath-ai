import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './app/components/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Background colors
        'bg': {
          'primary': 'var(--bg-primary)',
          'secondary': 'var(--bg-secondary)',
          'tertiary': 'var(--bg-tertiary)',
          'elevated': 'var(--bg-elevated)',
          'input': 'var(--bg-input)',
        },
        // Text colors
        'text': {
          'primary': 'var(--text-primary)',
          'secondary': 'var(--text-secondary)',
          'tertiary': 'var(--text-tertiary)',
          'muted': 'var(--text-muted)',
        },
        // Accent colors
        'accent': {
          'blue': 'var(--accent-blue)',
          'blue-dim': 'var(--accent-blue-dim)',
          'purple': 'var(--accent-purple)',
          'purple-dim': 'var(--accent-purple-dim)',
          'green': 'var(--accent-green)',
          'green-dim': 'var(--accent-green-dim)',
          'red': 'var(--accent-red)',
          'amber': 'var(--accent-amber)',
        },
        // Border colors
        'border': {
          'subtle': 'var(--border-subtle)',
          'default': 'var(--border-default)',
          'hover': 'var(--border-hover)',
        },
      },
      borderRadius: {
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'lg': 'var(--radius-lg)',
        'xl': 'var(--radius-xl)',
        'full': 'var(--radius-full)',
      },
      boxShadow: {
        'sm': 'var(--shadow-sm)',
        'md': 'var(--shadow-md)',
        'lg': 'var(--shadow-lg)',
        'glow-blue': 'var(--shadow-glow-blue)',
        'glow-purple': 'var(--shadow-glow-purple)',
      },
      backgroundImage: {
        'gradient-primary': 'var(--gradient-primary)',
        'gradient-glow': 'var(--gradient-glow)',
      },
      fontFamily: {
        'sans': 'var(--font-sans)',
        'mono': 'var(--font-mono)',
      },
      spacing: {
        '0.25': '0.25rem',
        '0.5': '0.5rem',
        '0.75': '0.75rem',
        '1': '1rem',
        '1.25': '1.25rem',
        '1.5': '1.5rem',
        '2': '2rem',
        '2.5': '2.5rem',
        '3': '3rem',
        '4': '4rem',
      },
      maxWidth: {
        'container': 'var(--container-max-width)',
      },
    },
  },
  plugins: [],
};

export default config;
