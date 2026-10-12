import { afterEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error -- plain JS build config, no declaration file
import { resumeVitePlugins } from '../vite.plugins.js';

interface Hookable {
	name: string;
	resolveId?: (id: string) => string | undefined;
	load?: (id: string) => string | undefined;
	closeBundle?: (this: { meta: { watchMode: boolean } }) => void;
}

const roots: string[] = [];
afterEach(() => {
	for (const root of roots.splice(0)) {
		rmSync(root, { recursive: true, force: true });
	}
});

/** A package tree with resume data for `locales`, and a dist/ the build already wrote. */
function packageRoot(locales: string[], { dist = true } = {}): string {
	const root = mkdtempSync(join(tmpdir(), 'resume-plugins-'));
	roots.push(root);
	for (const locale of locales) {
		mkdirSync(join(root, 'public/data', locale), { recursive: true });
		writeFileSync(join(root, 'public/data', locale, 'resume.json'), '{}');
	}
	// A directory without resume.json is not a locale.
	mkdirSync(join(root, 'public/data/drafts'), { recursive: true });
	if (dist) {
		mkdirSync(join(root, 'dist'));
	}
	return root;
}

function plugin(name: string, options: { siteUrl?: string; root: string }): Hookable {
	const found = (resumeVitePlugins(options) as Hookable[]).find((p) => p.name === name);
	if (!found) {
		throw new Error(`no plugin ${name}`);
	}
	return found;
}

function closeBundle(p: Hookable, watchMode = false): void {
	p.closeBundle?.call({ meta: { watchMode } });
}

describe('resume-locales', () => {
	test('serves the sorted locales that have a resume.json as a virtual module', () => {
		const p = plugin('resume-locales', { root: packageRoot(['fr', 'en']) });
		const id = p.resolveId?.('virtual:resume-locales');
		expect(id).toBe('\0virtual:resume-locales');
		expect(p.load?.(id ?? '')).toBe('export const RESUME_LOCALES = ["en","fr"];');
		expect(p.resolveId?.('react')).toBeUndefined();
		expect(p.load?.('react')).toBeUndefined();
	});

	test('writes a sitemap of every locale and a robots.txt pointing at it, from the site origin only', () => {
		const root = packageRoot(['en', 'fr']);
		closeBundle(plugin('resume-locales', { siteUrl: ' https://cv.example.org/some/path ', root }));

		expect(readFileSync(join(root, 'dist/sitemap.xml'), 'utf8')).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://cv.example.org/en</loc></url>
  <url><loc>https://cv.example.org/fr</loc></url>
</urlset>
`);
		expect(readFileSync(join(root, 'dist/robots.txt'), 'utf8')).toBe(`User-agent: *
Allow: /

Sitemap: https://cv.example.org/sitemap.xml
`);
	});

	test('escapes a locale name that would break the XML', () => {
		const root = packageRoot(['a&b<c']);
		closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org', root }));
		expect(readFileSync(join(root, 'dist/sitemap.xml'), 'utf8')).toContain(
			'<loc>https://cv.example.org/a&amp;b&lt;c</loc>',
		);
	});

	test.each([
		['no site URL', { siteUrl: undefined }, false],
		['a blank site URL', { siteUrl: '   ' }, false],
		['a watch build', { siteUrl: 'https://cv.example.org' }, true],
	])('writes nothing for %s', (_label, { siteUrl }, watchMode) => {
		const root = packageRoot(['en']);
		closeBundle(plugin('resume-locales', { siteUrl, root }), watchMode);
		expect(existsSync(join(root, 'dist/sitemap.xml'))).toBe(false);
	});

	test('writes nothing without a dist or without any locale', () => {
		const noDist = packageRoot(['en'], { dist: false });
		closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org', root: noDist }));
		expect(existsSync(join(noDist, 'dist'))).toBe(false);

		const noLocale = packageRoot([]);
		closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org', root: noLocale }));
		expect(existsSync(join(noLocale, 'dist/sitemap.xml'))).toBe(false);
	});
});

describe('copy-public-static-to-dist', () => {
	test('copies data, assets and robots.txt into dist', () => {
		const root = packageRoot(['en']);
		mkdirSync(join(root, 'public/assets'));
		writeFileSync(join(root, 'public/assets/logo.svg'), '<svg/>');
		writeFileSync(join(root, 'public/robots.txt'), 'User-agent: *\n');

		closeBundle(plugin('copy-public-static-to-dist', { root }));

		expect(readFileSync(join(root, 'dist/data/en/resume.json'), 'utf8')).toBe('{}');
		expect(readFileSync(join(root, 'dist/assets/logo.svg'), 'utf8')).toBe('<svg/>');
		expect(readFileSync(join(root, 'dist/robots.txt'), 'utf8')).toBe('User-agent: *\n');
	});

	test('does nothing in a watch build or without a dist', () => {
		const watched = packageRoot(['en']);
		closeBundle(plugin('copy-public-static-to-dist', { root: watched }), true);
		expect(existsSync(join(watched, 'dist/data'))).toBe(false);

		const noDist = packageRoot(['en'], { dist: false });
		closeBundle(plugin('copy-public-static-to-dist', { root: noDist }));
		expect(existsSync(join(noDist, 'dist'))).toBe(false);
	});
});
