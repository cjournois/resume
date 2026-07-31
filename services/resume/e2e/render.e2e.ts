import { expect, test } from '@playwright/test';
import { EN, s, sectionTitles } from './fixtures/strings';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		window.localStorage.clear();
	});
});

test('the resume renders its content region with every section', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('region', { name: s(EN, 'aria.resumeContent') })).toBeVisible();
	for (const title of sectionTitles(EN)) {
		await expect(page.getByRole('heading', { name: title })).toBeVisible();
	}
});

test('the header exposes its contact links as a labelled list', async ({ page }) => {
	await page.goto('/');

	const contacts = page.getByRole('list', { name: s(EN, 'aria.contactLinks') });
	await expect(contacts).toBeVisible();
	await expect(contacts.getByRole('link').first()).toBeVisible();
});

// The loading and error branches both render a bare <main> with no sections, so a suite that only
// ever saw the happy path would pass identically against a resume that failed to load.
test('a failed data load renders the error branch, not an empty resume', async ({ page }) => {
	await page.route('**/data/**/resume.json', (route) => route.fulfill({ status: 500, body: 'nope' }));

	await page.goto('/');

	await expect(page.getByRole('heading', { name: s(EN, 'work.sectionTitle') })).toBeHidden();
	await expect(page.getByRole('main')).toBeVisible();
});
