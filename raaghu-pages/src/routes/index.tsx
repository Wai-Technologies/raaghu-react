import { Navigate, type RouteObject } from 'react-router-dom';
import HomePage from '@/pages/HomePage';
import DashboardPage from '@/pages/DashboardPage';
import FormsPage from '@/pages/FormsPage';

export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/dashboard', element: <DashboardPage /> },
  { path: '/forms', element: <FormsPage /> },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
];
