/** `bun test --preload ./test/bun-preload.ts` — mocks, JSDOM, Bun coverage (see `package.json` `test-coverage`). */
import { mock } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

void mock.module('virtual:resume-locales', () => ({ RESUME_LOCALES: ['en', 'fr'] as const }));

function bunfigTestSectionSetsCoverageTrue(packageRoot: string): boolean {
	let dir = path.resolve(packageRoot);
	for (let i = 0; i < 16; i++) {
		const file = path.join(dir, 'bunfig.toml');
		if (existsSync(file)) {
			let inTest = false;
			for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
				const t = rawLine.replace(/#.*/, '').trim();
				if (t.startsWith('[')) {
					inTest = /^\[\s*test\s*\]$/i.test(t);
					continue;
				}
				if (inTest && /^coverage\s*=\s*true\b/i.test(t)) {
					return true;
				}
			}
		}
		const parent = path.dirname(dir);
		if (parent === dir) {
			break;
		}
		dir = parent;
	}
	return false;
}

function shouldPreloadSrcForCoverage(packageRoot: string): boolean {
	if ((process.env.npm_lifecycle_script ?? '').includes('--coverage')) {
		return true;
	}
	if (process.env.BUN_TEST_PRELOAD_SRC === '1') {
		return true;
	}
	for (const a of process.argv) {
		if (a === '--coverage' || /^--coverage(?:=|$)/.test(a)) {
			return true;
		}
	}
	return bunfigTestSectionSetsCoverageTrue(packageRoot);
}

const w = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', {
	url: 'https://resume.example.com/en',
	pretendToBeVisual: true,
}).window as unknown as Window & typeof globalThis;
globalThis.window = w;
globalThis.document = w.document;
globalThis.navigator = w.navigator;
globalThis.localStorage = w.localStorage;
// Bun's global scope has no DOM constructors, and the library components reach for the bare globals
// (`instanceof Element`) rather than `window.Element` — so a render throws without these.
globalThis.Element = w.Element;
globalThis.HTMLElement = w.HTMLElement;
globalThis.Node = w.Node;

await (async (): Promise<void> => {
	const packageRoot = path.join(import.meta.dirname, '..');
	if (!shouldPreloadSrcForCoverage(packageRoot)) {
		return;
	}
	const src = path.join(import.meta.dirname, '../src');
	for (const f of new Bun.Glob('**/*.{ts,tsx}').scanSync(src)) {
		const n = f.replaceAll('\\', '/');
		if (n.endsWith('.d.ts')) {
			continue;
		}
		try {
			await import(pathToFileURL(path.join(src, f)).href);
		} catch (err) {
			// eslint-disable-next-line no-console -- surfaced only when a src module fails coverage preload import
			console.warn(`[bun-preload] coverage preload skipped ${n}:`, err);
		}
	}
})();
