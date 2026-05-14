@import url('https://fonts.googleapis.com/css2?family=Helvetica+Neue:wght@400;500;700;800&display=swap');
@import "tailwindcss";
@plugin "@tailwindcss/typography";

@theme {
  --color-primary: #3b82f6;
  --color-surface: #0f0f0f;
  --color-surface-active: #111111;
  --color-background: #050505;
  
  --color-text-main: #ffffff;
  --color-text-secondary: #e5e7eb;
  --color-text-muted: #9ca3af;
  --color-text-faint: #6b7280;
  
  --color-border-main: #222222;
  --color-border-light: #333333;
  --color-border-faint: rgba(255, 255, 255, 0.05);

  --font-sans: 'Helvetica Neue', Arial, sans-serif;
  --font-display: 'Helvetica Neue', Arial, sans-serif;
}

body {
  background-color: var(--color-background);
  color: var(--color-text-main);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

/* Custom utility for active card */
@layer utilities {
  .card-active {
    border-color: var(--color-primary);
    background-color: var(--color-surface-active);
  }
}

