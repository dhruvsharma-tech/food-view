import { expect, test } from '@playwright/test';

const customer = { id: 'customer-demo', name: 'Asha Customer', email: 'asha@example.com', role: 'CUSTOMER' };
const partner = { id: 'partner-demo', name: 'Ravi Partner', email: 'ravi@example.com', role: 'FOOD_PARTNER' };

async function restoreAs(page, user) {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user } }));
}

async function expectNoHorizontalOverflow(page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    content: document.documentElement.scrollWidth,
    overflowing: [...document.querySelectorAll('body *')]
      .map((element) => ({ tag: element.tagName, className: element.className?.toString(), right: Math.round(element.getBoundingClientRect().right), text: element.textContent?.trim().slice(0, 50) }))
      .filter((element) => element.right > window.innerWidth + 1)
      .slice(0, 8),
  }));
  expect(widths.content, JSON.stringify(widths.overflowing)).toBeLessThanOrEqual(widths.viewport);
}

test('customer shell fits the design breakpoints and changes navigation', async ({ page }) => {
  await restoreAs(page, customer);
  await page.route('**/api/dishes**', (route) => route.fulfill({ json: { dishes: [] } }));
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Customer navigation' })).toBeVisible();

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoHorizontalOverflow(page);
    if (width < 1024) {
      await expect(page.locator('.mobile-nav')).toBeVisible();
      await expect(page.locator('.customer-header .customer-nav')).toBeHidden();
    } else {
      await expect(page.locator('.customer-header .customer-nav')).toBeVisible();
      await expect(page.locator('.mobile-nav')).toBeHidden();
    }
  }
});

test('partner mobile navigation closes on Escape and restores focus', async ({ page }) => {
  await restoreAs(page, partner);
  await page.route('**/api/partner/**', (route) => route.fulfill({ json: { overview: { restaurant: null }, orders: [] } }));
  await page.route('**/api/orders**', (route) => route.fulfill({ json: { orders: [] } }));
  await page.goto('/partner');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoHorizontalOverflow(page);
    if (width < 1024) {
      await expect(page.getByRole('button', { name: 'Open partner menu' })).toBeVisible();
      await expect(page.locator('.partner-sidebar')).toBeHidden();
    } else {
      await expect(page.locator('.partner-sidebar')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Open partner menu' })).toBeHidden();
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const menuButton = page.getByRole('button', { name: 'Open partner menu' });
  await menuButton.click();
  const dialog = page.getByRole('dialog', { name: 'Partner navigation' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(menuButton).toBeFocused();

  await menuButton.click();
  await dialog.getByRole('link', { name: 'Orders' }).click();
  await expect(page.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible();
  await expect(dialog).toBeHidden();
});

test('auth form stays usable at 320px and uses visible labels', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED' } } }));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/auth');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'FoodView home' })).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expectNoHorizontalOverflow(page);
  await expect(page.getByLabel('Email')).toBeVisible();
});
