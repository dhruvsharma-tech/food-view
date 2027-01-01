import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

const authMocks = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn() }));

vi.mock('../../store/auth.js', () => ({
  useAuthStore: (selector) => selector(authMocks),
}));

function CurrentPath() {
  const location = useLocation();
  return <output aria-label="Current route">{location.pathname}</output>;
}

function renderAuthPage() {
  return render(
    <MemoryRouter initialEntries={['/auth']}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={<CurrentPath />} />
        <Route path="/partner/overview" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>,
  );
}

import AuthPage from './AuthPage.jsx';

describe('AuthPage role-based navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function register(role) {
    authMocks.register.mockResolvedValue({ role });
    renderAuthPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'FoodView Tester' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: `${role.toLowerCase()}@example.com` } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password-123' } });
    if (role === 'FOOD_PARTNER') fireEvent.click(screen.getByRole('button', { name: 'Food partner' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create account', exact: true }));
    const expectedRoute = role === 'FOOD_PARTNER' ? '/partner/overview' : '/';
    await waitFor(() => expect(screen.getByLabelText('Current route')).toHaveTextContent(expectedRoute));
  }

  it('sends customer registration to Bites', async () => {
    await register('CUSTOMER');
    expect(authMocks.register).toHaveBeenCalledWith({
      name: 'FoodView Tester', email: 'customer@example.com', password: 'test-password-123', role: 'CUSTOMER',
    });
    expect(screen.getByLabelText('Current route')).toHaveTextContent('/');
  });

  it('sends food partner registration to the partner overview', async () => {
    await register('FOOD_PARTNER');
    expect(authMocks.register).toHaveBeenCalledWith({
      name: 'FoodView Tester', email: 'food_partner@example.com', password: 'test-password-123', role: 'FOOD_PARTNER',
    });
    expect(screen.getByLabelText('Current route')).toHaveTextContent('/partner/overview');
  });

  it('sends a successful customer login to Bites', async () => {
    authMocks.login.mockResolvedValue({ role: 'CUSTOMER' });
    renderAuthPage();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'customer@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in', exact: true }));

    await waitFor(() => expect(screen.getByLabelText('Current route')).toHaveTextContent('/'));
    expect(authMocks.login).toHaveBeenCalledWith({ email: 'customer@example.com', password: 'test-password-123' });
  });
});
