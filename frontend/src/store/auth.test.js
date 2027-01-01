import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiMocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock('../api/client.js', () => ({ api: apiMocks }));

import { useAuthStore } from './auth.js';

describe('authentication session restore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, loading: true, error: null });
  });

  it('restores the current user from the HttpOnly cookie session', async () => {
    const user = { id: 'customer-1', role: 'CUSTOMER' };
    apiMocks.get.mockResolvedValue({ data: { user } });

    await expect(useAuthStore.getState().restore()).resolves.toEqual(user);
    expect(apiMocks.get).toHaveBeenCalledWith('/auth/me');
    expect(useAuthStore.getState()).toMatchObject({ user, loading: false, error: null });
  });

  it('clears the session when the cookie is no longer valid', async () => {
    useAuthStore.setState({ user: { id: 'expired-session' }, loading: true, error: 'old error' });
    apiMocks.get.mockRejectedValue(new Error('Unauthenticated'));

    await expect(useAuthStore.getState().restore()).resolves.toBeNull();
    expect(useAuthStore.getState()).toMatchObject({ user: null, loading: false, error: null });
  });
});
