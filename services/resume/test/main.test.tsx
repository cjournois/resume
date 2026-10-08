import { afterEach, describe, expect, it, vi } from 'bun:test';
import enUi from '../public/data/en/ui.json';
import { installCommandPaletteDomStubs } from './dom-stubs';
import { findByText } from './testing-library';

// main.tsx renders on import, so each case loads a fresh instance through a distinct query string.
function loadEntrypoint(instance: string): Promise<unknown> {
	return import(`../src/main.tsx?${instance}`);
}

describe('main entrypoint', () => {
	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should refuse to start when the page has no #root element', async () => {
		const load = loadEntrypoint('without-root');

		await expect(load).rejects.toThrow('Missing #root element');
	});

	it('should mount the app into the #root element', async () => {
		installCommandPaletteDomStubs();
		vi.spyOn(globalThis, 'fetch').mockImplementation(
			(() => new Promise<Response>(() => undefined)) as unknown as typeof globalThis.fetch,
		);
		const root = document.createElement('div');
		root.id = 'root';
		document.body.append(root);

		await loadEntrypoint('with-root');

		expect(await findByText(root, enUi.page.loading)).not.toBeNull();
	});
});
