import { mock } from 'bun:test';
import path from 'node:path';
import { importAllSources } from '@cjournois/bun-test-setup';
// @ts-expect-error -- plain JS build config, no declaration file
import { collectResumeViews } from '../vite.plugins.js';

const RESUME_LOCALES = ['en', 'fr'] as const;
void mock.module('virtual:resume-locales', () => ({
	RESUME_LOCALES,
	RESUME_VIEWS: collectResumeViews(path.join(import.meta.dirname, '..'), RESUME_LOCALES),
}));

// TODO(https://github.com/oven-sh/bun/issues/50422): Bun's built-in undici shadows the installed one and lacks the interceptors jsdom calls; drop once Bun ships it.
const jsdomDir = path.dirname(Bun.resolveSync('jsdom/package.json', import.meta.dirname));
const undici: unknown = await import(Bun.resolveSync('undici/index.js', jsdomDir));
void mock.module('undici', () => undici);
const { JSDOM } = await import('jsdom');

const w = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', {
	url: 'https://resume.example.com/en',
	pretendToBeVisual: true,
}).window as unknown as Window & typeof globalThis;
globalThis.window = w;
globalThis.document = w.document;
globalThis.navigator = w.navigator;
globalThis.localStorage = w.localStorage;
globalThis.Element = w.Element;
globalThis.HTMLElement = w.HTMLElement;
globalThis.Node = w.Node;

await importAllSources(path.join(import.meta.dirname, '../src'), { exclude: ['main.tsx'] });
