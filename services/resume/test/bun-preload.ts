import { mock } from 'bun:test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

void mock.module('virtual:resume-locales', () => ({ RESUME_LOCALES: ['en', 'fr'] as const }));

const w = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', {
	url: 'https://resume.example.com/en',
	pretendToBeVisual: true,
}).window as unknown as Window & typeof globalThis;
globalThis.window = w;
globalThis.document = w.document;
globalThis.navigator = w.navigator;
globalThis.localStorage = w.localStorage;
// The library uses bare `instanceof Element`, and Bun's global scope has no DOM constructors.
globalThis.Element = w.Element;
globalThis.HTMLElement = w.HTMLElement;
globalThis.Node = w.Node;

// Every src file is imported up front so one never exercised by a test still shows in coverage as 0%.
await (async (): Promise<void> => {
	const src = path.join(import.meta.dirname, '../src');
	for (const f of new Bun.Glob('**/*.{ts,tsx}').scanSync(src)) {
		const n = f.replaceAll('\\', '/');
		if (n.endsWith('.d.ts')) {
			continue;
		}
		try {
			await import(pathToFileURL(path.join(src, f)).href);
		} catch (err) {
			// The Vite entry mounts on import and must refuse a page without #root; every other failure is a bug.
			if (n === 'main.tsx' && err instanceof Error && err.message === 'Missing #root element') {
				continue;
			}
			throw new Error(`[bun-preload] cannot import src/${n}`, { cause: err });
		}
	}
})();
