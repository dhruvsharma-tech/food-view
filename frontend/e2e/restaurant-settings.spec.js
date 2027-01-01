import { expect, test } from '@playwright/test';

test('lets a food partner set pickup coordinates from current location', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success) => success({ coords: { latitude: 23.5251234, longitude: 77.8081367 } }),
      },
    });
  });
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user: { id: 'partner-e2e', role: 'FOOD_PARTNER', name: 'Partner' } } }));
  await page.route('**/api/restaurants/me', (route) => route.fulfill({ json: { restaurant: null } }));
  await page.route('**/api/profile', (route) => route.fulfill({ json: { profile: { notificationSettings: {} } } }));

  await page.goto('/partner/settings');

  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.getByRole('button', { name: 'Use current location' }).click();
  await expect(page.getByLabel('Latitude')).toHaveValue('23.525123');
  await expect(page.getByLabel('Longitude')).toHaveValue('77.808137');
});
