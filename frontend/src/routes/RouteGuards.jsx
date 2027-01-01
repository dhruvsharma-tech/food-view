import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Brand, LoadingState } from '../components/DesignSystem.jsx';
import { useAuthStore } from '../store/auth.js';

export function RequireRole({ role }) {
  const loading = useAuthStore((state) => state.loading);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  if (loading) return <main className="app-shell"><Brand /><LoadingState label="Checking your account" /></main>;
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to={user.role === 'FOOD_PARTNER' ? '/partner/overview' : '/'} replace />;
  return <Outlet />;
}
