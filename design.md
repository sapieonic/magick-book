# Design: MagickBook

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: modern-minimal
- Shape of the first page: app screen
- Theme: Dusk (by request)
- Axes: dark/grotesk-sans/cool · posture: committed

## Tokens
`src/app/tokens.css` holds the Dusk scale. `src/app/globals.css` maps the existing Daybook class names onto those roles, including light fog and dark slate.
```css
:root {
  --color-paper: oklch(17.5% 0.014 268);  --color-paper-2: oklch(21% 0.016 268);  --color-paper-3: oklch(25% 0.017 268);
  --color-ink: oklch(96% 0.006 75);  --color-ink-2: oklch(85% 0.010 262);  --color-muted: oklch(70% 0.016 262);  --color-rule: oklch(30% 0.016 266);
  --color-accent: oklch(77% 0.10 274);  --color-accent-ink: oklch(19% 0.035 274);  --color-focus: oklch(80% 0.10 274);
  --color-accent-2: oklch(83% 0.095 62);
  --font-display: "Wix Madefor Display", ui-sans-serif, system-ui, sans-serif;  --font-body: "Wix Madefor Text", ui-sans-serif, system-ui, sans-serif;
  --radius-card: 18px;  --radius-pill: 999px;  --rule-hair: 1px;  --shadow-card: none;
}
```
Due stays apricot. Overdue is a separate red so aging and status pills stay distinct. Light mode uses fog paper and bone wells.

## Controls
- Primary: periwinkle fill, accent-ink label, pill, 34px in the app (44px on phones)
- Secondary: hairline on the control surface, same height

## Motion
- Character: calm; state only; under reduced motion everything ends at once.

## Exports
`src/app/tokens.css` and `src/app/globals.css` in this project.
