import { Buffer } from 'node:buffer';
import { expect, test } from '@playwright/test';

test('partner sees a video preview after uploading media', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user: { id: 'partner-e2e', role: 'FOOD_PARTNER', name: 'Partner' } } }));
  await page.route('**/api/dishes/partner', (route) => route.fulfill({ json: { dishes: [] } }));
  await page.route('**/api/dishes/categories', (route) => route.fulfill({ json: { categories: [] } }));
  await page.route('**/api/dishes/media', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    await route.fulfill({ json: { media: { type: 'VIDEO', url: 'https://cdn.example.test/demo.mp4', thumbnail: 'https://cdn.example.test/demo.jpg' } } });
  });

  await page.goto('/partner/dishes');
  await page.getByRole('button', { name: 'Add dish' }).first().click();
  await page.getByLabel('Photo or short video').setInputFiles({ name: 'demo.mp4', mimeType: 'video/mp4', buffer: Buffer.from('fake video bytes') });
  await page.getByRole('button', { name: 'Upload to ImageKit' }).click();
  await expect(page.getByLabel('Video preview')).toBeVisible();
  await expect(page.getByLabel('Video preview')).toHaveAttribute('src', 'https://cdn.example.test/demo.mp4');
});
