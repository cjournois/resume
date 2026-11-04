import { test, expect } from '@playwright/test';

for (const [locale, ogLocale] of [
	['en', 'en_US'],
	['fr', 'fr_FR'],
] as const) {
	test(`/${locale} serves its own head without a redirect`, async ({ request }) => {
		const resp = await request.get(`/${locale}`, { maxRedirects: 0 });
		const html = await resp.text();

		expect(resp.status()).toBe(200);
		expect(html).toContain(`<html lang="${locale}">`);
		expect(html).toContain(`<link rel="canonical" href="https://cjournois.com/${locale}" />`);
		expect(html).toContain(`<meta property="og:locale" content="${ogLocale}" />`);
	});
}

test('the og:image is served as a png', async ({ request }) => {
	const resp = await request.get('/assets/og-image.png');

	expect(resp.headers()['content-type']).toBe('image/png');
});
