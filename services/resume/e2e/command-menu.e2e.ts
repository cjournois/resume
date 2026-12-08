import { expect, type Page, test } from '@playwright/test';
import { EN, FR, s, sectionTitles } from './fixtures/strings';

const PLACEHOLDER = s(EN, 'command.searchPlaceholder');

function setting(key: string, value: string): string {
	return s(EN, `command.${key}`).replace('{value}', value);
}

async function openMenu(page: Page): Promise<void> {
	const search = page.getByPlaceholder(PLACEHOLDER);
	await expect(async () => {
		if (!(await search.isVisible())) {
			await page.keyboard.press('ControlOrMeta+j');
		}
		await expect(search).toBeVisible({ timeout: 1_000 });
	}).toPass({ timeout: 10_000 });
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		window.localStorage.clear();
	});
	await page.goto('/');
	await expect(page.getByRole('heading', { name: s(EN, 'work.sectionTitle') })).toBeVisible();
});

test('the shortcut opens the menu and it lists every group', async ({ page }) => {
	await openMenu(page);

	for (const group of ['command.groupActions', 'command.groupLinks', 'command.groupSettings']) {
		await expect(page.getByText(s(EN, group), { exact: true })).toBeVisible();
	}
});

test('below xl the floating trigger opens the menu', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 900 });

	await page.getByRole('button', { name: s(EN, 'command.openMenuAria') }).click();

	await expect(page.getByPlaceholder(PLACEHOLDER)).toBeVisible();
});

test('the open menu holds focus and escape dismisses it', async ({ page }) => {
	await openMenu(page);
	await expect(page.getByPlaceholder(PLACEHOLDER)).toBeFocused();

	await page.keyboard.press('Escape');

	await expect(page.getByPlaceholder(PLACEHOLDER)).toBeHidden();
});

test('typing filters the list down to the matching command', async ({ page }) => {
	await openMenu(page);

	await page.getByPlaceholder(PLACEHOLDER).fill(s(EN, 'command.print'));

	await expect(page.getByRole('option', { name: s(EN, 'command.print') })).toBeVisible();
	await expect(page.getByRole('option', { name: /Theme/ })).toBeHidden();
});

test('a search with no match renders the empty state', async ({ page }) => {
	await openMenu(page);

	await page.getByPlaceholder(PLACEHOLDER).fill('zzzznotacommand');

	await expect(page.getByText(s(EN, 'command.empty'))).toBeVisible();
});

test('the language entry shows the current locale and cycles to the next one', async ({ page }) => {
	await openMenu(page);

	await page.getByRole('option', { name: setting('language', 'EN') }).click();

	await expect(page.getByRole('heading', { name: sectionTitles(FR)[0] })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', FR);
});

test('toggling skills details flips the setting label', async ({ page }) => {
	await openMenu(page);
	await page.getByRole('option', { name: s(EN, 'command.skillsShowDetails') }).click();

	await openMenu(page);

	await expect(page.getByRole('option', { name: s(EN, 'command.skillsHideDetails') })).toBeVisible();
});

test('the theme entry shows the current theme and switches between light and dark', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await openMenu(page);

	await page.getByRole('option', { name: setting('theme', s(EN, 'command.themeLight')) }).click();
	await expect(page.locator('html')).toHaveAttribute('data-cj-theme', 'dark');

	await openMenu(page);
	await page.getByRole('option', { name: setting('theme', s(EN, 'command.themeDark')) }).click();
	await expect(page.locator('html')).toHaveAttribute('data-cj-theme', 'light');
});

test('searching for a value finds the setting entry that holds it', async ({ page }) => {
	await openMenu(page);

	await page.getByPlaceholder(PLACEHOLDER).fill('dark');

	await expect(page.getByRole('option', { name: /Theme/ })).toBeVisible();
});
