import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AuthPage from './features/auth/AuthPage.jsx';
import { RequireRole } from './routes/RouteGuards.jsx';
import { useAuthStore } from './store/auth.js';

function PlaceholderPage({ title }) {
  return <main className="app-shell"><a className="brand" href="/" aria-label="FoodView home">FoodView<i className="brand-dot" aria-hidden="true" /></a><h1>{title}</h1></main>;
}

function AppRoutes() {
  const restore = useAuthStore((state) => state.restore);
  useEffect(() => { restore(); }, [restore]);

  return <Routes>
    <Route path="/auth" element={<AuthPage />} />
    <Route element={<RequireRole role="CUSTOMER" />}>
      <Route index element={<PlaceholderPage title="Bites" />} />
      <Route path="saved" element={<PlaceholderPage title="Saved" />} />
      <Route path="cart" element={<PlaceholderPage title="Cart" />} />
      <Route path="profile" element={<PlaceholderPage title="Profile" />} />
      <Route path="orders/:id" element={<PlaceholderPage title="Your order" />} />
    </Route>
    <Route element={<RequireRole role="FOOD_PARTNER" />}>
      <Route path="partner/overview" element={<PlaceholderPage title="Partner overview" />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
