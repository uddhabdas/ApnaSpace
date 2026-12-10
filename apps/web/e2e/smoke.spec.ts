import { test, expect } from '@playwright/test';

test('marketing home loads', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/ApnaSpace/i);
});

test('API health from browser context', async ({ request }) => {
  const api = process.env.PLAYWRIGHT_API_URL ?? 'http://localhost:4000';
  const res = await request.get(`${api}/health`);
  expect(res.ok()).toBeTruthy();
  const json = await res.json();
  expect(json.success).toBe(true);
});