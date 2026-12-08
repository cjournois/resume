import { afterEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
// @ts-expect-error -- plain JS build config, no declaration file
import { resumeVitePlugins } from '../vite.plugins.js';

interface Hookable {
	name: string;
	resolveId?: (id: string) => string | undefined;
	load?: (id: string) => string | undefined;
	closeBundle?: CloseBundle | { order: string; sequential: boolean; handler: CloseBundle };
}

type CloseBundle = (this: { meta: { watchMode: boolean } }) => void;

const roots: string[] = [];
afterEach(() => {
	for (const root of roots.splice(0)) {
		rmSync(root, { recursive: true, force: true });
	}
});

function packageRoot(locales: string[], { dist = true, resumes = {} as Record<string, object> } = {}): string {
	const root = mkdtempSync(join(tmpdir(), 'resume-plugins-'));
	roots.push(root);
	for (const locale of locales) {
		mkdirSync(join(root, 'public/data', locale), { recursive: true });
		writeFileSync(join(root, 'public/data', locale, 'resume.json'), JSON.stringify(resumes[locale] ?? {}));
	}
	mkdirSync(join(root, 'public/data/drafts'), { recursive: true });
	if (dist) {
		mkdirSync(join(root, 'dist'));
	}
	return root;
}

function writeView(root: string, locale: string, id: string, view: object): void {
	mkdirSync(join(root, 'public/data', locale, 'views'), { recursive: true });
	writeFileSync(join(root, 'public/data', locale, 'views', `${id}.json`), JSON.stringify(view));
}

function plugin(name: string, options: { siteUrl?: string; root: string }): Hookable {
	const found = (resumeVitePlugins(options) as Hookable[]).find((p) => p.name === name);
	if (!found) {
		throw new Error(`no plugin ${name}`);
	}
	return found;
}

function closeBundle(p: Hookable, watchMode = false): void {
	const hook = typeof p.closeBundle === 'object' ? p.closeBundle.handler : p.closeBundle;
	hook?.call({ meta: { watchMode } });
}

describe('resume-locales', () => {
	test('serves the sorted locales that have a resume.json, and their views, as a virtual module', () => {
		const root = packageRoot(['fr', 'en']);
		writeView(root, 'fr', 'dsi', { label: 'DSI' });
		writeView(root, 'fr', 'architect', { label: 'Architecte' });
		writeFileSync(join(root, 'public/data/fr/views/notes.txt'), 'not a view');
		const p = plugin('resume-locales', { root });
		const id = p.resolveId?.('virtual:resume-locales');
		expect(id).toBe('\0virtual:resume-locales');
		expect(p.load?.(id ?? '')).toBe(
			'export const RESUME_LOCALES = ["en","fr"];\nexport const RESUME_VIEWS = {"en":[],"fr":[{"id":"architect","label":"Architecte"},{"id":"dsi","label":"DSI"}]};',
		);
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

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Generic</title>
    <meta name="description" content="Generic." />
    <meta property="og:type" content="profile" />
    <meta property="og:title" content="Generic" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="module" src="/static/index.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>
`;

const RESUMES = {
	en: { name: 'Jane Doe', about: 'Architect', summary: 'Builds "platforms" & teams.' },
	fr: { name: 'Jane Doe', about: 'Architecte', summary: "Conçoit l'architecture." },
};

function localeBuild({ masterdataLocale }: { masterdataLocale?: string } = {}): string {
	const root = packageRoot(['en', 'fr'], { resumes: RESUMES });
	writeFileSync(join(root, 'dist/index.html'), TEMPLATE);
	if (masterdataLocale) {
		writeFileSync(join(root, 'public/data/masterdata.json'), JSON.stringify({ default: { locale: masterdataLocale } }));
	}
	closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org/', root }));
	return root;
}

describe('resume-locales per-locale index.html', () => {
	test('writes each locale its own head and keeps the rest of the template', () => {
		const root = localeBuild();
		const fr = readFileSync(join(root, 'dist/fr/index.html'), 'utf8');

		expect(fr).toBe(`<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Jane Doe | Architecte</title>
    <meta name="description" content="Conçoit l&#39;architecture." />
    <meta name="author" content="Jane Doe" />
    <link rel="canonical" href="https://cv.example.org/fr" />
    <link rel="alternate" hreflang="en" href="https://cv.example.org/en" />
    <link rel="alternate" hreflang="fr" href="https://cv.example.org/fr" />
    <link rel="alternate" hreflang="x-default" href="https://cv.example.org/en" />
    <meta property="og:title" content="Jane Doe | Architecte" />
    <meta property="og:description" content="Conçoit l&#39;architecture." />
    <meta property="og:url" content="https://cv.example.org/fr" />
    <meta property="og:locale" content="fr_FR" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:image" content="https://cv.example.org/assets/og-image.png" />
    <meta property="og:image:alt" content="Jane Doe — Architecte" />
    <meta name="twitter:title" content="Jane Doe | Architecte" />
    <meta name="twitter:description" content="Conçoit l&#39;architecture." />
    <meta name="twitter:image" content="https://cv.example.org/assets/og-image.png" />
    <meta property="og:type" content="profile" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="module" src="/static/index.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>
`);
		expect(readFileSync(join(root, 'dist/index.html'), 'utf8')).toBe(TEMPLATE);
	});

	test('escapes resume text in the English head', () => {
		const en = readFileSync(join(localeBuild(), 'dist/en/index.html'), 'utf8');

		expect(en).toContain('<html lang="en">');
		expect(en).toContain('<meta name="description" content="Builds &quot;platforms&quot; &amp; teams." />');
		expect(en).toContain('<link rel="canonical" href="https://cv.example.org/en" />');
		expect(en).not.toContain('Generic');
	});

	test('points x-default at the masterdata default locale', () => {
		const en = readFileSync(join(localeBuild({ masterdataLocale: 'fr' }), 'dist/en/index.html'), 'utf8');

		expect(en).toContain('<link rel="alternate" hreflang="x-default" href="https://cv.example.org/fr" />');
	});

	test('falls back to the first locale for x-default when neither masterdata nor en has one', () => {
		const root = packageRoot(['de', 'fr'], { resumes: { de: RESUMES.en, fr: RESUMES.fr } });
		writeFileSync(join(root, 'dist/index.html'), TEMPLATE);
		writeFileSync(join(root, 'public/data/masterdata.json'), JSON.stringify({ default: { locale: 'ko' } }));
		closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org', root }));

		expect(readFileSync(join(root, 'dist/fr/index.html'), 'utf8')).toContain(
			'<link rel="alternate" hreflang="x-default" href="https://cv.example.org/de" />',
		);
	});

	test('fails the build when the template has no viewport meta to anchor the head', () => {
		const root = packageRoot(['en'], { resumes: { en: RESUMES.en } });
		writeFileSync(join(root, 'dist/index.html'), '<html lang="en"><head></head></html>');

		expect(() => closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org', root }))).toThrow(
			'no viewport meta',
		);
	});

	test('skips the locale pages when the build wrote no index.html', () => {
		const root = packageRoot(['en'], { resumes: { en: RESUMES.en } });
		closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org', root }));

		expect(existsSync(join(root, 'dist/sitemap.xml'))).toBe(true);
		expect(existsSync(join(root, 'dist/en'))).toBe(false);
	});
});

describe('resume-locales per-view index.html', () => {
	const ARCHITECT = { label: 'Architecte', about: 'Architecte solutions', summary: 'Relie les systèmes.' };

	function viewBuild(): string {
		const root = packageRoot(['en', 'fr'], { resumes: RESUMES });
		writeFileSync(
			join(root, 'dist/index.html'),
			TEMPLATE.replace('<title>', '<meta name="robots" content="index, follow" />\n    <title>'),
		);
		writeView(root, 'fr', 'architect', ARCHITECT);
		closeBundle(plugin('resume-locales', { siteUrl: 'https://cv.example.org/', root }));
		return root;
	}

	test('writes each view a head titled from the view, canonical to itself and kept out of the index', () => {
		const html = readFileSync(join(viewBuild(), 'dist/fr/architect/index.html'), 'utf8');

		expect(html).toContain('<html lang="fr">');
		expect(html).toContain('<title>Jane Doe | Architecte solutions</title>');
		expect(html).toContain('<meta name="description" content="Relie les systèmes." />');
		expect(html).toContain('<link rel="canonical" href="https://cv.example.org/fr/architect" />');
		expect(html).toContain('<meta name="robots" content="noindex" />');
		expect(html).not.toContain('index, follow');
		expect(html).not.toContain('hreflang');
	});

	test('keeps the locale pages indexable and the views out of the sitemap', () => {
		const root = viewBuild();

		expect(readFileSync(join(root, 'dist/fr/index.html'), 'utf8')).toContain(
			'<meta name="robots" content="index, follow" />',
		);
		expect(readFileSync(join(root, 'dist/sitemap.xml'), 'utf8')).not.toContain('architect');
		expect(existsSync(join(root, 'dist/en/architect'))).toBe(false);
	});

	test('fails the build on a view without a label', () => {
		const root = packageRoot(['fr'], { resumes: { fr: RESUMES.fr } });
		writeView(root, 'fr', 'architect', { about: 'a', summary: 's' });

		expect(() => plugin('resume-locales', { root }).load?.('\0virtual:resume-locales')).toThrow(
			'architect.json has no label',
		);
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

describe('precompress-dist', () => {
	test('writes a gzip twin of every text file that compresses, and leaves the rest alone', () => {
		const root = packageRoot([]);
		const page = `<html>${'<p>resume</p>'.repeat(200)}</html>`;
		mkdirSync(join(root, 'dist/static'), { recursive: true });
		writeFileSync(join(root, 'dist/static/app.js'), 'export const a = 1;\n'.repeat(100));
		writeFileSync(join(root, 'dist/en.html'), page);
		writeFileSync(join(root, 'dist/robots.txt'), 'x');
		writeFileSync(join(root, 'dist/static/font.woff2'), 'woff2'.repeat(100));

		closeBundle(plugin('precompress-dist', { root }));

		expect(gunzipSync(readFileSync(join(root, 'dist/static/app.js.gz'))).toString()).toBe(
			'export const a = 1;\n'.repeat(100),
		);
		expect(gunzipSync(readFileSync(join(root, 'dist/en.html.gz'))).toString()).toBe(page);
		expect(existsSync(join(root, 'dist/robots.txt.gz'))).toBe(false);
		expect(existsSync(join(root, 'dist/static/font.woff2.gz'))).toBe(false);
	});

	test('runs after every other plugin so the locale pages it compresses are final', () => {
		const p = plugin('precompress-dist', { root: packageRoot([]) });
		const plugins = resumeVitePlugins({ root: packageRoot([]) }) as Hookable[];

		expect(plugins.at(-1)?.name).toBe('precompress-dist');
		expect(p.closeBundle).toMatchObject({ order: 'post', sequential: true });
	});

	test('does nothing in a watch build or without a dist', () => {
		const watched = packageRoot([]);
		writeFileSync(join(watched, 'dist/index.html'), '<html></html>'.repeat(50));
		closeBundle(plugin('precompress-dist', { root: watched }), true);
		expect(existsSync(join(watched, 'dist/index.html.gz'))).toBe(false);

		const noDist = packageRoot([], { dist: false });
		closeBundle(plugin('precompress-dist', { root: noDist }));
		expect(existsSync(join(noDist, 'dist'))).toBe(false);
	});
});
