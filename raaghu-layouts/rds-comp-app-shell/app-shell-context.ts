import { createContext, useContext } from 'react';

export interface AppShellContextValue {
  mobileSidebarOpen: boolean;
  toggleMobileSidebar: () => void;
}

export const AppShellContext = createContext<AppShellContextValue | null>(null);

export const useAppShellContext = () => useContext(AppShellContext);
