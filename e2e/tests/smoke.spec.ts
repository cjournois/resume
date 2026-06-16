import { test, expect } from '@playwright/test';

// Confirms the deployed static site builds and serves: the document loads with a
// 2xx and the SPA shell renders (title is set in public/index.html).
test('portfolio loads', async ({ page }) => {
	const resp = await page.goto('/');
	expect(resp?.ok()).toBeTruthy();
	await expect(page).toHaveTitle(/Journois|Portfolio/);
});
