import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth.js';

export function RequireRole({ role }) {
  const loading = useAuthStore((state) => state.loading);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (loading) {
    return <main className="app-shell" aria-live="polite"><a className="brand" href="/" aria-label="FoodView home">FoodView<i className="brand-dot" aria-hidden="true" /></a><p role="status">Checking your account…</p></main>;
  }
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to={user.role === 'FOOD_PARTNER' ? '/partner/overview' : '/'} replace />;
  return <Outlet />;
}
