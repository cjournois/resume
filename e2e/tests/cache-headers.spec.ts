import { test, expect } from '@playwright/test';

test('resume data revalidates on every load', async ({ request }) => {
	const resp = await request.get('/data/en/resume.json');

	expect(resp.headers()['cache-control']).toBe('no-cache');
});

test('index.html revalidates on every load', async ({ request }) => {
	const resp = await request.get('/en');

	expect(resp.headers()['cache-control']).toBe('no-cache');
});

test('unhashed public assets revalidate', async ({ request }) => {
	const resp = await request.get('/assets/forgejo.svg');

	expect(resp.headers()['cache-control']).toBe('no-cache');
});

test('hashed bundles are immutable and keep security headers', async ({ request }) => {
	const html = await (await request.get('/')).text();
	const bundle = html.match(/\/static\/[^"]+\.js/)?.[0];
	expect(bundle).toBeDefined();

	const resp = await request.get(bundle!);

	expect(resp.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
	expect(resp.headers()['x-frame-options']).toBe('SAMEORIGIN');
});
