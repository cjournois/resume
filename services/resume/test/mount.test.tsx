import { afterEach, describe, expect, it, setSystemTime, vi } from 'bun:test';
import { mountApp } from '@/mount';
import { readPublicFile, render } from '@/prerender';
import { resetResumeDataLoadCaches } from '@/util/resume';
import { installCommandPaletteDomStubs } from './dom-stubs';
import { findByText } from './testing-library';

function prerenderedRoot(html: string): HTMLElement {
	const root = document.createElement('div');
	root.innerHTML = html;
	document.body.append(root);
	return root;
}

describe('mountApp', () => {
	afterEach(() => {
		document.body.innerHTML = '';
		resetResumeDataLoadCaches();
		vi.restoreAllMocks();
		setSystemTime();
	});

	it('should refuse to mount when there is no root element', () => {
		expect(() => {
			void mountApp(null);
		}).toThrow('Missing #root element');
	});

	it('should hydrate the prerendered page without a mismatch, even years after the build', async () => {
		installCommandPaletteDomStubs();
		setSystemTime(new Date('2026-12-20'));
		const root = prerenderedRoot(await render('/en'));
		resetResumeDataLoadCaches();
		setSystemTime(new Date('2030-01-15'));
		const errors = vi.spyOn(console, 'error');
		const reported = vi.fn();
		window.addEventListener('error', reported);
		vi.spyOn(globalThis, 'fetch').mockImplementation(((url: string) =>
			readPublicFile(url)) as unknown as typeof globalThis.fetch);

		await mountApp(root);
		await new Promise((resolve) => setTimeout(resolve, 50));

		window.removeEventListener('error', reported);
		expect(root.querySelector('#resume-name')?.textContent).toBe('Corentin Journois');
		expect(errors.mock.calls.map(String).filter((call) => /hydrat/i.test(call))).toEqual([]);
		expect(reported).not.toHaveBeenCalled();
	});

	it('should fall back to a client render when the route data fails to load', async () => {
		installCommandPaletteDomStubs();
		const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.spyOn(globalThis, 'fetch').mockImplementation((() =>
			Promise.reject(new Error('offline'))) as unknown as typeof globalThis.fetch);
		const root = prerenderedRoot('<p>static</p>');

		await mountApp(root);

		expect(await findByText(root, /offline/)).not.toBeNull();
		errors.mockRestore();
	});
});
