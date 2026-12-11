import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppShellDisplayType,
  RdsAppBar,
  RdsAvatar,
  RdsBadge,
  RdsBox,
  RdsCompAppShell,
  RdsIconButton,
  RdsMenu,
  RdsSidebar,
  RdsStack,
  useRaaghuLogoSrc,
  useRaaghuTheme,
} from '@waiin/raaghu-react';
import DashboardIcon from '@mui/icons-material/Dashboard';
import BellIcon from '@mui/icons-material/Notifications';
import SunIcon from '@mui/icons-material/WbSunny';
import MoonIcon from '@mui/icons-material/NightsStay';
import SystemThemeIcon from '@mui/icons-material/SettingsBrightness';
import './MainLayout.scss';

const APP_NAME = 'Raaghu Design System';
const THEME_MENU_ID = 'theme-mode-menu';

/** Side navigation. Add one entry per page. */
const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
];

const THEME_MODES = [
  { id: 'system', label: 'System', hint: 'Follow device', icon: <SystemThemeIcon fontSize="small" /> },
  { id: 'light', label: 'Light', hint: 'Always light', icon: <SunIcon fontSize="small" /> },
  { id: 'dark', label: 'Dark', hint: 'Always dark', icon: <MoonIcon fontSize="small" /> },
] as const;

/** App frame: top bar, side navigation and the routed page. */
export default function MainLayout() {
  const logoSrc = useRaaghuLogoSrc();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { mode, setMode, isDark } = useRaaghuTheme();
  const [themeMenuAnchor, setThemeMenuAnchor] = useState<HTMLElement | null>(null);
  const themeMenuOpen = Boolean(themeMenuAnchor);

  const themeMenuItems = THEME_MODES.map((option) => ({
    id: option.id,
    label: option.label,
    shortcut: option.hint,
    icon: option.icon,
    color: mode === option.id ? 'primary' : undefined,
    onClick: () => {
      setMode(option.id);
      setThemeMenuAnchor(null);
    },
  }));

  let themeIcon = <MoonIcon fontSize="small" />;
  if (mode === 'system') themeIcon = <SystemThemeIcon fontSize="small" />;
  else if (isDark) themeIcon = <SunIcon fontSize="small" />;

  const header = (
    <div className="rds-appshell-appbar rds-appshell-appbar--fixed">
      <RdsAppBar
        color="default"
        title=""
        showLogo
        logo={<img src={logoSrc} alt={APP_NAME} className="main-layout__appbar-logo" />}
        showSearch
        searchPlaceholder="Search…"
        actions={
          <RdsStack direction="row" alignItems="center" spacing={1.5}>
            <RdsIconButton size="small" className="main-layout__action" aria-label="Notifications, 3 unread">
              <RdsBadge badgeContent={3} color="error" className="main-layout__badge">
                <BellIcon fontSize="small" />
              </RdsBadge>
            </RdsIconButton>
            <RdsIconButton
              size="small"
              className="main-layout__action"
              aria-label="Change theme"
              aria-haspopup="menu"
              aria-controls={themeMenuOpen ? THEME_MENU_ID : undefined}
              aria-expanded={themeMenuOpen || undefined}
              onClick={(event) => setThemeMenuAnchor(event.currentTarget)}
            >
              {themeIcon}
            </RdsIconButton>
            <RdsMenu
              id={THEME_MENU_ID}
              anchorEl={themeMenuAnchor}
              open={themeMenuOpen}
              onClose={() => setThemeMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              items={themeMenuItems}
            />
            <RdsBox className="main-layout__user">
              <RdsAvatar name="John Doe" description="Admin" size="small" />
            </RdsBox>
          </RdsStack>
        }
      />
    </div>
  );

  const sidebar = (
    <RdsStack className="main-layout__sidebar">
      <RdsBox className="main-layout__sidebar-header">
        <img src={logoSrc} alt={APP_NAME} className="main-layout__sidebar-logo" />
      </RdsBox>
      <RdsSidebar
        open
        variant="permanent"
        layout="raaghu"
        showLogo={false}
        avatarCollapsedSrc={logoSrc}
        items={NAV_ITEMS.map((item) => ({
          icon: item.icon,
          label: item.label,
          selected: pathname === item.path,
          onClick: () => navigate(item.path),
        }))}
      />
    </RdsStack>
  );

  return (
    <RdsCompAppShell displayType={AppShellDisplayType.Default} header={header} sidebar={sidebar} className="main-layout">
      <RdsBox component="main" className="main-layout__content">
        <Outlet />
      </RdsBox>
    </RdsCompAppShell>
  );
}
