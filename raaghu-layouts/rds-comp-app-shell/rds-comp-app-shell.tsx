import { ReactNode, useState, useEffect, useCallback, useMemo, forwardRef } from "react";
import Box from "@mui/material/Box";
import "./rds-comp-app-shell.scss";
import { AppShellDisplayType } from "./shell-types";
export { AppShellDisplayType };
import { AppShellContext } from "./app-shell-context";
import { GetShellLayoutCss } from "./shell-layout";
import { joinClassNames, type RdsStylingProps } from "../../raaghu-elements/shared/utils/styling-props";

export interface RdsCompAppShellProps extends RdsStylingProps {
  displayType: AppShellDisplayType;
  topbar?: ReactNode;
  sidebar?: ReactNode;
  children?: ReactNode;
  mobileSidebarOpen?: boolean;
  onMobileSidebarToggle?: () => void;
}

const RdsCompAppShell = forwardRef<HTMLDivElement, RdsCompAppShellProps>(function RdsCompAppShell(props, ref) {
  const [internalMobileSidebarOpen, setInternalMobileSidebarOpen] = useState(false);
  
  const mobileSidebarOpen = props.mobileSidebarOpen ?? internalMobileSidebarOpen;
  const toggleInternalSidebar = useCallback(() => setInternalMobileSidebarOpen((open) => !open), []);
  const handleMobileSidebarToggle = props.onMobileSidebarToggle ?? toggleInternalSidebar;

  const contextValue = useMemo(
    () => ({ mobileSidebarOpen, toggleMobileSidebar: handleMobileSidebarToggle }),
    [mobileSidebarOpen, handleMobileSidebarToggle]
  );

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleMobileSidebarToggle();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen, handleMobileSidebarToggle]);

  return (
    <AppShellContext.Provider value={contextValue}>
      <Box ref={ref} className={joinClassNames(`${GetShellLayoutCss(props.displayType)} ${mobileSidebarOpen ? 'mobile-sidebar-open' : ''}`, props.className)} sx={props.sx} style={props.style}>
        <div className="sidebar-layout">
          {props.sidebar}
        </div>
        <div className="topnav-layout">
          {props.topbar}
          {props.children}
        </div>
        {mobileSidebarOpen && (
          <button
            type="button"
            className="mobile-sidebar-backdrop"
            onClick={handleMobileSidebarToggle}
            aria-label="Close sidebar overlay"
          />
        )}
      </Box>
    </AppShellContext.Provider>
  );
});
RdsCompAppShell.displayName = 'RdsCompAppShell';
export default RdsCompAppShell;
