import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RaaghuThemeProvider } from '@waiin/raaghu-react';
import MainLayout from '@/layouts/MainLayout';
import DashboardPage from '@/pages/DashboardPage';

/** Root component: theme provider and routes. Add one <Route> per page. */
export default function App() {
  return (
    <RaaghuThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </RaaghuThemeProvider>
  );
}
