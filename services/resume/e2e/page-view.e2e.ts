import { expect, test } from '@playwright/test';

test('a client-side route change reports one page view, the first load none', async ({ page }) => {
	const beacons: string[] = [];
	page.on('request', (request) => {
		const { pathname, search } = new URL(request.url());
		if (pathname.startsWith('/_pv')) {
			beacons.push(pathname + search);
		}
	});
	await page.goto('/');

	await page.evaluate(() => {
		window.history.pushState(null, '', '/fr?utm_source=test');
		window.history.replaceState(null, '', '/fr?utm_source=test');
	});

	await expect.poll(() => beacons).toEqual(['/_pv/fr?utm_source=test']);
});
