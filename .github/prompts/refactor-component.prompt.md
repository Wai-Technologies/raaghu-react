---
name: refactor-component
description: "Move one Raaghu component's styles onto design tokens (var(--rds-*)). Pass the folder name, e.g. 'rds-button' or 'rds-comp-filter-button'."
parameters:
  - name: component
    description: "Component folder name (e.g. 'rds-button', 'rds-comp-filter-button')"
    required: true
---

# Refactor a component onto design tokens

Refactor `{{component}}` so its SCSS and `sx` use only `--rds-*` design tokens. Follow the token rules in `.claude/CLAUDE.md`.

## Steps

1. Find the folder: `raaghu-elements/{{component}}/` or `raaghu-components/{{component}}/`.
2. List what the token checks report for this component:
   ```bash
   npm run lint:tokens -- --inventory
   ```
3. Replace each raw value with a token from `docs/TOKENS.md`:
   - colors → `var(--rds-color-*)`, `var(--rds-text-*)`, `var(--rds-background-*)`
   - translucent colors → `color-mix(in srgb, var(--rds-color-black) 12%, transparent)`
   - spacing and sizes → `var(--rds-spacing-*)`, `var(--rds-size-*)`
   - font size, weight, line height, letter spacing, durations → their scale tokens
4. If no token matches, add it to `raaghu-react-themes/tokens/design-tokens.ts`, map it in `build-rds-css-vars.ts`, then run `npm run docs:tokens`. Don't hardcode the value.
5. Keep every selector under the component's BEM block. No `!important`, no `[data-theme='dark']` selectors.
6. Lower the counts in `scripts/token-baselines.json` if they dropped:
   ```bash
   npm run lint:tokens -- --set-baseline
   ```
7. Check:
   ```bash
   npm run lint
   npx jest {{component}}
   ```
   Then look at the component's stories in light and dark mode (`npm run storybook`).

Don't commit unless asked.
