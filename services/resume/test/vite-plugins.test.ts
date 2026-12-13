import { afterEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeSite } from '@cjournois/vite-seo-ts';
// @ts-expect-error -- plain JS build config, no declaration file
import { resumeRoutes, resumeVitePlugins } from '../vite.plugins.js';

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

const PROFILE = {
	name: 'Jane Doe',
	initials: 'JD',
	location: 'Paris',
	avatarUrl: 'https://cv.example.org/avatar.png',
	contact: {
		email: 'jane@example.com',
		social: [
			{ name: 'Forgejo (self-hosted)', url: 'https://git.example.com/jane', icon: 'forgejo' },
			{ name: 'GitHub', url: 'https://github.com/jane', icon: 'github' },
		],
	},
	work: [],
	education: [],
	skills: ['TypeScript', 'Rust', 'TypeScript'],
};

const RESUMES = {
	en: { ...PROFILE, about: 'Architect', summary: 'Builds "platforms" & teams.' },
	fr: { ...PROFILE, about: 'Architecte', summary: "Conçoit l'architecture." },
};

const ARCHITECT = { label: 'Architecte', about: 'Architecte solutions', summary: 'Relie les systèmes.' };

const ORIGIN = 'https://cv.example.org';

async function siteBuild({ masterdataLocale }: { masterdataLocale?: string } = {}): Promise<string> {
	const root = packageRoot(['en', 'fr'], { resumes: RESUMES });
	writeFileSync(join(root, 'dist/index.html'), TEMPLATE);
	writeView(root, 'fr', 'architect', ARCHITECT);
	if (masterdataLocale) {
		writeFileSync(join(root, 'public/data/masterdata.json'), JSON.stringify({ default: { locale: masterdataLocale } }));
	}
	await writeSite(join(root, 'dist'), ORIGIN, resumeRoutes(root, ORIGIN));
	return root;
}

function page(root: string, route: string): string {
	return readFileSync(join(root, 'dist', route, 'index.html'), 'utf8');
}

function jsonLd(html: string): Record<string, unknown>[] {
	return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
		(match) => JSON.parse(match[1] ?? '') as Record<string, unknown>,
	);
}

describe('resumeRoutes', () => {
	test('gives the bare domain, each locale and each view a route', () => {
		const root = packageRoot(['en', 'fr'], { resumes: RESUMES });
		writeView(root, 'fr', 'architect', ARCHITECT);

		expect(resumeRoutes(root, ORIGIN).map((route: { path: string }) => route.path)).toEqual([
			'/',
			'/en',
			'/fr',
			'/fr/architect',
		]);
	});

	test('writes each locale its own head and keeps the rest of the template', async () => {
		const root = await siteBuild();
		const fr = page(root, 'fr');

		expect(fr).toContain('<html lang="fr">');
		expect(fr).toContain('<title>Jane Doe | Architecte</title>');
		expect(fr).toContain('<meta name="description" content="Conçoit l&#39;architecture." />');
		expect(fr).toContain('<link rel="canonical" href="https://cv.example.org/fr" />');
		expect(fr).toContain('<link rel="alternate" hreflang="x-default" href="https://cv.example.org/en" />');
		expect(fr).toContain('<meta property="og:locale:alternate" content="en_US" />');
		expect(fr).toContain('<meta property="og:image" content="https://cv.example.org/assets/og-image.png" />');
		expect(fr).toContain('<meta property="og:type" content="profile" />');
		expect(fr).not.toContain('Generic');
	});

	test('serves the default locale at the bare domain, canonical to it and out of the sitemap', async () => {
		const root = await siteBuild({ masterdataLocale: 'fr' });
		const home = page(root, '');

		expect(home).toContain('<html lang="fr">');
		expect(home).toContain('<link rel="canonical" href="https://cv.example.org/fr" />');
		expect(jsonLd(home)[0]).toMatchObject({ url: 'https://cv.example.org/fr' });
		expect(readFileSync(join(root, 'dist/sitemap.xml'), 'utf8').match(/<loc>/g)).toHaveLength(2);
	});

	test('escapes resume text in the English head', async () => {
		const en = page(await siteBuild(), 'en');

		expect(en).toContain('<meta name="description" content="Builds &quot;platforms&quot; &amp; teams." />');
	});

	test('bakes one ProfilePage JSON-LD whose Person links every profile', async () => {
		const [profile, ...rest] = jsonLd(page(await siteBuild(), 'en'));

		expect(rest).toHaveLength(0);
		expect(profile).toMatchObject({
			'@type': 'ProfilePage',
			url: 'https://cv.example.org/en',
			inLanguage: 'en-US',
			mainEntity: {
				'@type': 'Person',
				name: 'Jane Doe',
				sameAs: ['https://git.example.com/jane', 'https://github.com/jane'],
				knowsAbout: ['TypeScript', 'Rust'],
			},
		});
	});

	test('points x-default at the masterdata default locale', async () => {
		const en = page(await siteBuild({ masterdataLocale: 'fr' }), 'en');

		expect(en).toContain('<link rel="alternate" hreflang="x-default" href="https://cv.example.org/fr" />');
	});

	test('falls back to the first locale for x-default when neither masterdata nor en has one', () => {
		const root = packageRoot(['de', 'fr'], { resumes: { de: RESUMES.en, fr: RESUMES.fr } });
		writeFileSync(join(root, 'public/data/masterdata.json'), JSON.stringify({ default: { locale: 'ko' } }));

		const fr = resumeRoutes(root, ORIGIN).find((route: { path: string }) => route.path === '/fr');

		expect(fr.head.alternates).toContainEqual({ hreflang: 'x-default', href: 'https://cv.example.org/de' });
	});

	test('titles a view from the view, keeps it canonical to itself and out of the index and sitemap', async () => {
		const root = await siteBuild();
		const html = page(root, 'fr/architect');

		expect(html).toContain('<title>Jane Doe | Architecte solutions</title>');
		expect(html).toContain('<link rel="canonical" href="https://cv.example.org/fr/architect" />');
		expect(html).toContain('<meta name="robots" content="noindex" />');
		expect(html).not.toContain('hreflang');
		expect(jsonLd(html)[0]).toMatchObject({ url: 'https://cv.example.org/fr/architect' });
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

describe('plugin order', () => {
	test('precompresses last, after the prerendered pages are written', () => {
		const names = (resumeVitePlugins({ root: packageRoot([]) }) as Hookable[]).map((p) => p.name);

		expect(names.at(-1)).toBe('vite-seo-precompress');
		expect(names.indexOf('vite-seo')).toBeGreaterThan(names.indexOf('copy-public-static-to-dist'));
	});
});
