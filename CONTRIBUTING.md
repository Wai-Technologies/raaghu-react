# Contributing to Raaghu React Design System

When contributing, please first discuss the change you wish to make via issue or email with the repository owners.

---

## Quick start

```bash
npm install
npm run pages     # start the raaghu-pages demo app
npm run storybook # start Storybook on port 6006
npm run test      # run Jest unit tests
npm run lint      # ESLint, Stylelint and the design-token checks
```

---

## Adding a new component or element

Copy the folder layout of an existing component (see `docs/README.md`):

| File | Contents |
|------|----------|
| `rds-my-widget.tsx` | Component with a typed `RdsMyWidgetProps` interface; every public prop documented with `/** */` |
| `rds-my-widget.scss` | BEM styles using `var(--rds-*)` tokens |
| `rds-my-widget.stories.tsx` | Stories, with a `play:` function on `Default` |
| `rds-my-widget.test.tsx` | Jest tests, including a `jest-axe` check |

Then export it from `raaghu-elements/index.ts` (or `raaghu-components/index.ts`) with its props type.

---

## Naming conventions

| Thing | Rule | Example |
|-------|------|---------|
| Element prefix | `rds-` | `rds-badge` |
| Component prefix | `rds-comp-` | `rds-comp-kanban-board` |
| Props interface | `RdsXxxProps` or `RdsCompXxxProps` | `RdsBadgeProps` |
| `displayName` | Must match component name | `RdsBadge.displayName = 'RdsBadge'` |
| Story exports | PascalCase | `export const Default`, `export const Disabled` |
| SCSS classes | BEM with `rds-` prefix | `.rds-badge`, `.rds-badge--large` |

### Prop naming conventions

Use MUI-aligned canonical prop names for shared concepts. Prefer these for new APIs and Storybook controls. Keep legacy names only as `@deprecated` aliases with `warnDeprecatedProp` / `resolveDeprecatedProp` until a major release.

| Concept | Canonical | Deprecated aliases |
|---------|-----------|--------------------|
| Disabled / loading / open | `disabled`, `loading`, `open` | `isDisabled`, `isLoading`, `isOpen` |
| Size / color / visual | `size`, `color`, `variant` | `selectSize`, `buttonSize`, `colorVariant`, `colorType`, `styleType`, string `style` (use `style` only for CSSProperties) |
| Form meta | `label`, `required`, `helperText`, `placeholder` | `labelText`, `isMandatory`, `isRequired`, `hintText`, `placeholderText` |
| Icons | `startIcon`, `endIcon`, `icon` | `leftIcon`, `rightIcon`, `changeLeftIcon`, `isShowLeftIcon` |
| Close | `onClose` | Prefer over `onDismiss` when the intent is the same |
| Enum style | lowercase `'small' \| 'medium' \| 'large'` | Avoid PascalCase string enums for new APIs |
| `onChange` (custom controls) | `(value) => void` — value-first; optional `(value, event)` when the DOM/MUI event is useful | Event-only `(event) => void` on custom controls (migrate with a deprecation warning when practical) |
| `onChange` (thin MUI wrappers) | Keep MUI `(event, value) => void` (e.g. toggle group, file uploader, emoji picker, `RdsInput` / TextField) | Do not rewrite these to value-only |

Do not unify names when semantics differ (e.g. Accordion `expanded` vs Dialog `open`; Tooltip `placement` vs FAB `position`).

---

## Design token rules

**Always use CSS custom properties — never hardcode values.**

```scss
/* ✅ Correct */
color: var(--rds-text-primary);
padding: var(--rds-spacing-sm);
border-radius: var(--rds-radius-base);
transition: var(--rds-motion-transition-fast);

/* ❌ Wrong */
color: #333;
padding: 8px;
```

| Token prefix | Examples |
|--------|---------|
| `--rds-spacing-*` | `xxs` `xs` `sm` `md` `lg` `xl` `2xl` |
| `--rds-font-size-*` | `xs` `sm` `md` `lg` `xl` `2xl` |
| `--rds-font-weight-*` | `regular` `medium` `semibold` `bold` |
| `--rds-radius-*` | `base` `md` `lg` |
| `--rds-border-radius-*` | `xs` `sm` `md` `lg` `xl` `full` |
| `--rds-motion-*` | `duration-fast` `transition-base` `easing-in-out` |
| `--rds-text-*` | `primary` `secondary` `disabled` |
| `--rds-primary-*` | `main` `light` `dark` |
| `--rds-border-*` | `default` `strong` `focus` |

---

## Writing stories

Every story file must:

- Import from `@storybook/react-vite` (not `@storybook/react`)
- Have `tags: ['autodocs', 'stable']` (or `'beta'` for new/experimental)
- Export a `Default` story with a `play:` function

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from '@storybook/test';

export const Default: Story = {
  args: { label: 'Example' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Example')).toBeInTheDocument();
  },
};
```

---

## Writing tests

Every test file must:

- Mock the SCSS import: `jest.mock('./rds-xxx.scss', () => ({}))`
- Include a `describe('Accessibility')` block with `jest-axe`

```tsx
import { axe } from 'jest-axe';

describe('Accessibility', () => {
  it('has no axe accessibility violations', async () => {
    const { container } = render(<RdsMyWidget {...defaultProps} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## Accessibility requirements

- `aria-label` on every icon-only button
- `role="button"` + `tabIndex={0}` + `onKeyDown` on interactive `<div>` / `<span>`
- `aria-disabled` when disabled

---

## CI checks on every PR

| Check | Gates |
|-------|-------|
| Style governance | Design-token rules (`npm run lint:tokens`) |
| Type check | `npm run type-check:all` |
| Unit tests | `npm test` |
| Package quality | Build, declarations, package size and contents |
| Consumer smoke | The built package renders in a fresh Vite app |
| Bundle size | Size budgets per entry |

Run `npm run lint`, `npm run type-check:all` and `npm test` before opening a PR.

---

## Branch strategy

| Branch | Purpose |
|--------|---------|
| `production` | Live releases |
| `development` | Integration — all PRs target here |
| `user/<name>/<task>` | Feature / fix branches |

PR title format: `type(scope): description`
Examples: `feat(button): add loading state`, `fix(modal): close on Escape key`

Please note we have a code of conduct, please follow it in all your interactions with the project.

## Pull Request Process

1. Fill in the pull request template.
2. Update the README or `docs/` when you change public behavior.
3. Mark renamed or removed props `@deprecated` first; removals happen only in a major version (`docs/COMPONENT_DEPRECATION_POLICY.md`).
4. A maintainer merges the PR after review and green checks.

## Code of Conduct

This project follows the [Code of Conduct](./CODE_OF_CONDUCT.md). By taking part you agree to it.
