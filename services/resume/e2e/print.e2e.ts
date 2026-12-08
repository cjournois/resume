import { expect, test } from '@playwright/test';
import { EN, s } from './fixtures/strings';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		window.localStorage.clear();
	});
});

test('the printed resume keeps the headline and languages and drops pre-career jobs', async ({ page }) => {
	await page.goto('/en');
	await page.emulateMedia({ media: 'print' });

	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByText('AI & Solutions Architect').first()).toBeVisible();
	await expect(page.getByRole('list', { name: s(EN, 'languages.sectionTitle') })).toBeVisible();
	await expect(page.getByText('Versatile Employee', { exact: true })).toBeHidden();
	await expect(page.getByText('Technical Architect', { exact: true })).toBeVisible();
});

test('printed section headings use normal letter spacing so text extraction keeps whole words', async ({ page }) => {
	await page.goto('/en');
	await page.emulateMedia({ media: 'print' });

	const heading = page.getByRole('heading', { name: s(EN, 'work.sectionTitle') });
	await expect(heading).toHaveCSS('letter-spacing', 'normal');
});
