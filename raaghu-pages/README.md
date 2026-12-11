# raaghu-pages

A reference app that uses `@waiin/raaghu-react` the way a consumer would: an app shell with a dashboard page. It is not published and is not part of the library build. For component docs, use Storybook (`npm run storybook`).

`@waiin/raaghu-react` is aliased to the library source in this repo (`vite.config.ts`, `tsconfig.json`), so changes to components show up here immediately.

## Run

From the repo root, after `npm install`:

```bash
npm run pages:dev         # http://localhost:5174
npm run pages:build
npm run pages:type-check
```

## Folder structure

```
raaghu-pages/
├── index.html
├── public/                  static files served as-is
└── src/
    ├── main.tsx             entry: global styles, renders <App />
    ├── App.tsx              theme provider and routes
    ├── layouts/
    │   ├── MainLayout.tsx   app shell: top bar, side navigation, <Outlet />
    │   └── MainLayout.scss
    ├── pages/
    │   ├── DashboardPage.tsx
    │   └── DashboardPage.scss
    └── styles/
        └── global.scss      app-wide styles
```

Each page is one `<Name>Page.tsx` with its `<Name>Page.scss` beside it. A larger app can split pages into feature folders when it needs to; this sample stays flat.

## Adding a page

1. Create `src/pages/<Name>Page.tsx` and `<Name>Page.scss`.
2. Add a `<Route>` for it in `src/App.tsx`, inside the `MainLayout` route.
3. Add a side navigation entry to `NAV_ITEMS` in `src/layouts/MainLayout.tsx`.

## Conventions

- Import components from `@waiin/raaghu-react`, never from `@mui/material`. Icons come from `@mui/icons-material`, the icon set Raaghu uses.
- Import app code with the `@/` alias (`@/pages/DashboardPage`), not long relative paths.
- Style with BEM classes in the page's `.scss` file (`.dashboard__kpi`), using `var(--rds-*)` tokens (see `docs/TOKENS.md`). No hex colors, no raw px, no `!important`.
- Keep sample data as constants at the top of the page, so swapping in an API call is a local change.
