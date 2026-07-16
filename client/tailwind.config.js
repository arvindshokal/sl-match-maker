// Kept for reference / tooling that expects a JS config.
// Active theme tokens are defined in src/index.css (@theme inline) for Tailwind v4.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--theme-bg)',
        surface: 'var(--theme-surface)',
        text: 'var(--theme-text)',
        'text-muted': 'var(--theme-text-muted)',
        primary: 'var(--theme-primary)',
        'primary-contrast': 'var(--theme-primary-contrast)',
        'accent-a': 'var(--theme-accent-a)',
        'accent-b': 'var(--theme-accent-b)',
        border: 'var(--theme-border)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        data: ['var(--font-data)'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
      },
    },
  },
};
