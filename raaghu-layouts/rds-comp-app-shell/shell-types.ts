export const AppShellDisplayType = {
  Basic: 'Basic',
  Header: 'Header',
  Default: 'Default',
  Relaxing: 'Relaxing',
  TopNav: 'Top Nav',
  SideNav: 'Side Nav',
  DoubleNav: 'Double Nav',
  TriPane: 'TriPane',
} as const;
export type AppShellDisplayType = (typeof AppShellDisplayType)[keyof typeof AppShellDisplayType];

export type AppShellVariant = 'default' | 'top-nav' | 'side-nav' | 'double-nav' | 'tri-pane' | 'relaxing';

export const VARIANT_DISPLAY_TYPE: Record<AppShellVariant, AppShellDisplayType> = {
  default: AppShellDisplayType.Default,
  'top-nav': AppShellDisplayType.TopNav,
  'side-nav': AppShellDisplayType.SideNav,
  'double-nav': AppShellDisplayType.DoubleNav,
  'tri-pane': AppShellDisplayType.TriPane,
  relaxing: AppShellDisplayType.Relaxing,
};
