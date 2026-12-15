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

test('/fr/architect serves the view head, kept out of the index', async ({ request }) => {
	const resp = await request.get('/fr/architect', { maxRedirects: 0 });
	const html = await resp.text();

	expect(resp.status()).toBe(200);
	expect(html).toContain('<html lang="fr">');
	expect(html).toContain('<title>Corentin Journois | Architecte technique &amp; solutions — intégration, standards, cloud</title>');
	expect(html).toContain('<link rel="canonical" href="https://cjournois.com/fr/architect" />');
	expect(html).toContain('<meta name="robots" content="noindex" />');
	expect(html).not.toContain('index, follow');
});

test('/en carries the resume body and one ProfilePage for crawlers that skip JavaScript', async ({ request }) => {
	const html = await (await request.get('/en')).text();
	const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map((match) =>
		JSON.parse(match[1] ?? ''),
	);

	expect(html).toContain('id="resume-name">Corentin Journois</h1>');
	expect(html).toContain('package registries hold all my code');
	expect(jsonLd).toHaveLength(1);
	expect(jsonLd[0]['@type']).toBe('ProfilePage');
	expect(jsonLd[0].mainEntity.sameAs).toContain('https://github.com/cjournois');
});

test('the bare domain serves the default resume, canonical to its locale', async ({ request }) => {
	const html = await (await request.get('/', { maxRedirects: 0 })).text();

	expect(html).toContain('<link rel="canonical" href="https://cjournois.com/en" />');
	expect(html).toContain('id="resume-name">Corentin Journois</h1>');
	expect(html).toContain('application/ld+json');
});

test('the sitemap lists the locales but no view', async ({ request }) => {
	const sitemap = await (await request.get('/sitemap.xml')).text();

	expect(sitemap).toContain('<loc>https://cjournois.com/fr</loc>');
	expect(sitemap).not.toContain('/fr/architect');
});

test('the og:image is served as a png', async ({ request }) => {
	const resp = await request.get('/assets/og-image.png');

	expect(resp.headers()['content-type']).toBe('image/png');
});
