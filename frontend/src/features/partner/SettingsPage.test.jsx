import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const apiMocks = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), patch: vi.fn() }));

vi.mock('../../api/client.js', () => ({
  api: apiMocks,
  apiMessage: () => 'Request failed.',
}));

import SettingsPage from './SettingsPage.jsx';

describe('partner restaurant settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.get.mockImplementation((path) => {
      if (path === '/restaurants/me') return Promise.resolve({ data: { restaurant: null } });
      return Promise.resolve({ data: { profile: { notificationSettings: {} } } });
    });
  });

  it('fills manual coordinate fields from the browser current location', async () => {
    const originalGeolocation = navigator.geolocation;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (success) => success({ coords: { latitude: 23.5251234, longitude: 77.8081367 } }) },
    });

    render(<MemoryRouter><SettingsPage /></MemoryRouter>);
    const latitude = await screen.findByLabelText('Latitude');
    const longitude = screen.getByLabelText('Longitude');
    fireEvent.click(screen.getByRole('button', { name: 'Use current location' }));

    await waitFor(() => {
      expect(latitude).toHaveValue(23.525123);
      expect(longitude).toHaveValue(77.808137);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Pickup coordinates updated.');

    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: originalGeolocation });
  });
});
