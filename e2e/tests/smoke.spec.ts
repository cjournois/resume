import { test, expect } from '@playwright/test';

test('portfolio loads', async ({ page }) => {
	const resp = await page.goto('/');
	expect(resp?.ok()).toBeTruthy();
	await expect(page).toHaveTitle(/Journois|Portfolio/);
});
