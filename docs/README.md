# Raaghu Design System — Documentation

New to the repo? Read the Architecture Overview, then CSS Architecture, then the Testing Guide.

| Guide | What it covers |
|---|---|
| [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) | Package layout, component hierarchy, token pipeline, tech stack |
| [CSS_ARCHITECTURE.md](./CSS_ARCHITECTURE.md) | SCSS file layout, BEM naming, token rules, override order, focus and motion |
| [THEME_INTEGRATION_GUIDE.md](./THEME_INTEGRATION_GUIDE.md) | Using `RaaghuThemeProvider` and the `--rds-*` variables in an app |
| [TOKENS.md](./TOKENS.md) | Every `--rds-*` variable with its light and dark value (generated: `npm run docs:tokens`) |
| [DESIGN_TOKENS_CHANGELOG.md](./DESIGN_TOKENS_CHANGELOG.md) | Token additions, renames and removals |
| [TESTING_GUIDE.md](./TESTING_GUIDE.md) | Jest and Vitest/Storybook tests: what each is for and how to run them |
| [COMPONENT_DEPRECATION_POLICY.md](./COMPONENT_DEPRECATION_POLICY.md) | How props and components are deprecated and removed |
| [LOCALIZATION_GUIDE.md](./LOCALIZATION_GUIDE.md) | Translating component text, date locales, known gaps |
| [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) | Licenses of bundled third-party code |

## Component folder

```
rds-{name}/
├── rds-{name}.tsx            component and its props interface
├── rds-{name}.scss           BEM styles using var(--rds-*) tokens
├── rds-{name}.test.tsx       Jest unit tests
├── rds-{name}.stories.tsx    Storybook stories
└── rds-{name}.figma.tsx      Figma Code Connect (optional)
```
