import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AuthPage from './features/auth/AuthPage.jsx';
import DishesPage from './features/partner/DishesPage.jsx';
import SettingsPage from './features/partner/SettingsPage.jsx';
import CustomerLayout from './layouts/CustomerLayout.jsx';
import PartnerLayout from './layouts/PartnerLayout.jsx';
import { RequireRole } from './routes/RouteGuards.jsx';
import { useAuthStore } from './store/auth.js';

function PlaceholderPage({ title }) {
  return <main className="page placeholder-page"><div className="page-heading"><div><h1>{title}</h1><p>This FoodView section is ready for its next build step.</p></div></div></main>;
}

function AppRoutes() {
  const restore = useAuthStore((state) => state.restore);
  useEffect(() => { restore(); }, [restore]);

  return <Routes>
    <Route path="/auth" element={<AuthPage />} />
    <Route element={<RequireRole role="CUSTOMER" />}>
      <Route element={<CustomerLayout />}>
        <Route index element={<PlaceholderPage title="Bites" />} />
        <Route path="explore" element={<PlaceholderPage title="Explore" />} />
        <Route path="saved" element={<PlaceholderPage title="Saved" />} />
        <Route path="cart" element={<PlaceholderPage title="Cart" />} />
        <Route path="profile" element={<PlaceholderPage title="Profile" />} />
        <Route path="restaurants/:id" element={<PlaceholderPage title="Restaurant" />} />
        <Route path="orders/:id" element={<PlaceholderPage title="Order details" />} />
      </Route>
    </Route>
    <Route element={<RequireRole role="FOOD_PARTNER" />}>
      <Route path="/partner" element={<PartnerLayout />}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<PlaceholderPage title="Overview" />} />
        <Route path="orders" element={<PlaceholderPage title="Orders" />} />
        <Route path="dishes" element={<DishesPage />} />
        <Route path="reviews" element={<PlaceholderPage title="Reviews" />} />
        <Route path="earnings" element={<PlaceholderPage title="Earnings" />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
