import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

const authState = vi.hoisted(() => ({ user: null, loading: false }));

vi.mock('../store/auth.js', () => ({
  useAuthStore: (selector) => selector(authState),
}));

import { RequireRole } from './RouteGuards.jsx';

function LocationOutput() {
  const location = useLocation();
  return <output aria-label="Current route">{JSON.stringify({ path: location.pathname, from: location.state?.from })}</output>;
}

function Page({ name }) {
  return <h1>{name}</h1>;
}

function renderProtectedRoute(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/auth" element={<LocationOutput />} />
        <Route path="/" element={<RequireRole role="CUSTOMER" />}>
          <Route index element={<Page name="Bites" />} />
        </Route>
        <Route element={<RequireRole role="CUSTOMER" />}>
          <Route path="/cart" element={<Page name="Cart" />} />
        </Route>
        <Route element={<RequireRole role="FOOD_PARTNER" />}>
          <Route path="/partner/overview" element={<Page name="Partner overview" />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('role protected routes', () => {
  beforeEach(() => {
    authState.user = null;
    authState.loading = false;
  });

  it('sends an unauthenticated customer route to sign in and remembers the route', () => {
    renderProtectedRoute('/cart');
    expect(JSON.parse(screen.getByLabelText('Current route').textContent)).toEqual({ path: '/auth', from: '/cart' });
  });

  it('allows a customer to open customer pages', () => {
    authState.user = { role: 'CUSTOMER' };
    renderProtectedRoute('/cart');
    expect(screen.getByRole('heading', { name: 'Cart' })).toBeInTheDocument();
  });

  it('sends a food partner away from customer pages', () => {
    authState.user = { role: 'FOOD_PARTNER' };
    renderProtectedRoute('/cart');
    expect(screen.getByRole('heading', { name: 'Partner overview' })).toBeInTheDocument();
  });

  it('sends a customer away from partner pages', () => {
    authState.user = { role: 'CUSTOMER' };
    renderProtectedRoute('/partner/overview');
    expect(screen.getByRole('heading', { name: 'Bites' })).toBeInTheDocument();
  });
});
