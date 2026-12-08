import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { EN, FR, s } from './fixtures/strings';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '../public/data');

function view(locale: string, id: string): { label: string; about: string } {
	return JSON.parse(readFileSync(join(DATA_DIR, locale, 'views', `${id}.json`), 'utf8'));
}

async function openMenu(page: Page, locale: string): Promise<void> {
	const search = page.getByPlaceholder(s(locale, 'command.searchPlaceholder'));
	await expect(async () => {
		if (!(await search.isVisible())) {
			await page.keyboard.press('ControlOrMeta+j');
		}
		await expect(search).toBeVisible({ timeout: 1_000 });
	}).toPass({ timeout: 10_000 });
}

function profileOption(page: Page, locale: string, value: string) {
	return page.getByRole('option', { name: s(locale, 'command.profile').replace('{value}', value) });
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		window.localStorage.clear();
	});
});

test('a fresh browser opening /fr/architect gets the French architect view', async ({ page }) => {
	await page.goto('/fr/architect');

	await expect(page.getByText(view(FR, 'architect').about)).toBeVisible();
	await expect(page).toHaveURL(/\/fr\/architect$/);
	await expect(page.locator('html')).toHaveAttribute('lang', FR);
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('the profile entry cycles through the views and the URL follows', async ({ page }) => {
	await page.goto('/en');
	await expect(page.getByRole('heading', { name: s(EN, 'work.sectionTitle') })).toBeVisible();

	await openMenu(page, EN);
	await profileOption(page, EN, s(EN, 'command.profileFull')).click();
	await expect(page).toHaveURL(/\/en\/ai-architect$/);
	await expect(page.getByText(view(EN, 'ai-architect').about)).toBeVisible();

	await openMenu(page, EN);
	await profileOption(page, EN, view(EN, 'ai-architect').label).click();
	await expect(page).toHaveURL(/\/en\/architect$/);

	await openMenu(page, EN);
	await profileOption(page, EN, view(EN, 'architect').label).click();
	await expect(page).toHaveURL(/\/en\/dsi$/);

	await openMenu(page, EN);
	await profileOption(page, EN, view(EN, 'dsi').label).click();
	await expect(page).toHaveURL(/\/en$/);
});

test('the printed view keeps its headline and links back to its own page', async ({ page }) => {
	await page.goto('/fr/architect');
	await page.emulateMedia({ media: 'print' });

	await expect(page.getByText(view(FR, 'architect').about)).toBeVisible();
	const website = page.getByRole('link', { name: /\/fr\/architect$/ });
	await expect(website).toBeVisible();
	await expect(website).toHaveAttribute('href', 'https://cjournois.com/fr/architect');
});
