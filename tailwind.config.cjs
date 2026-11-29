// Tailwind 3 theme (the same HSL tokens as src/css/styles.css).
// Compiled to _site/css/tailwind.css after every Eleventy build (see eleventy.config.js).
// Only classes that appear in the generated HTML end up in the CSS.
module.exports = {
  content: ["./_site/**/*.html"],
  theme: { extend: { colors: {
    border: 'hsl(var(--border))',
    background: 'hsl(var(--background))',
    foreground: 'hsl(var(--foreground))',
    muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
    card: 'hsl(var(--card))',
    primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
    secondary: 'hsl(var(--secondary))',
    accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
  }}},
};
