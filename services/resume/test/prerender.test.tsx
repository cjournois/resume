import { describe, expect, it } from 'bun:test';
import { readPublicFile, render } from '@/prerender';
import architect from '../public/data/fr/views/architect.json';

describe('prerender', () => {
	it('should render the full English resume, forge sentence included', async () => {
		const html = await render('/en');

		expect(html).toContain('Corentin Journois');
		expect(html).toContain('Assist Evolution');
		expect(html).toContain('package registries hold all my code');
		expect(html).toContain('href="https://github.com/cjournois"');
	});

	it('should render the default locale for the bare domain', async () => {
		expect(await render('/')).toBe(await render('/en'));
	});

	it('should render a view with its own headline', async () => {
		const html = await render('/fr/architect');

		expect(html).toContain(architect.about.replaceAll('&', '&amp;'));
	});

	it('should refuse a path that is not a resume route', async () => {
		await expect(render('/nope')).rejects.toThrow('/nope is not a resume route');
	});

	it('should answer 404 for a file missing from public/', async () => {
		expect((await readPublicFile('/data/missing.json')).status).toBe(404);
	});
});
