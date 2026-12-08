import { afterEach, describe, expect, it } from 'bun:test';
import { JSDOM } from 'jsdom';
import { applyResumeSeo } from '@/util/seo';
import { buildResumeHead, resumeHeadToHtml } from '@/util/seo/resume-head';
import type { ResumeData } from '@/util/types';
import raw from '../public/data/fr/resume.json';
import { mockResumeUi } from './mock-resume-ui';

const resumeData = { ...raw, skills: [], ui: mockResumeUi } as unknown as ResumeData;

const options = { locale: 'fr', locales: ['en', 'fr'], defaultLocale: 'en' } as const;

function headSnapshot(head: HTMLHeadElement, title: string) {
	const attrs = (selector: string, attr: string) =>
		[...head.querySelectorAll(selector)].map((el) => el.getAttribute(attr)).sort();
	const meta = (key: string, names: string[]) =>
		Object.fromEntries(names.map((name) => [name, attrs(`meta[${key}="${name}"]`, 'content')]));

	return {
		title,
		canonical: attrs('link[rel="canonical"]', 'href'),
		alternates: [...head.querySelectorAll('link[rel="alternate"]')]
			.map((el) => `${el.getAttribute('hreflang') ?? ''} ${el.getAttribute('href') ?? ''}`)
			.sort(),
		names: meta('name', ['description', 'author', 'twitter:title', 'twitter:description', 'twitter:image']),
		properties: meta('property', [
			'og:title',
			'og:description',
			'og:url',
			'og:locale',
			'og:locale:alternate',
			'og:image',
			'og:image:alt',
		]),
	};
}

describe('resume head', () => {
	const originalSiteUrl = process.env.VITE_SITE_URL;

	afterEach(() => {
		if (originalSiteUrl === undefined) {
			delete process.env.VITE_SITE_URL;
		} else {
			process.env.VITE_SITE_URL = originalSiteUrl;
		}
		document.head.innerHTML = '';
	});

	it('should make the client head match the head baked into the build', () => {
		process.env.VITE_SITE_URL = 'https://cjournois.com';
		const baked = new JSDOM(
			`<html><head>${resumeHeadToHtml(buildResumeHead(resumeData, { origin: 'https://cjournois.com', ...options }))}</head></html>`,
		).window.document;

		applyResumeSeo(resumeData, { schemaLanguage: 'fr-FR', ...options });

		expect(headSnapshot(document.head, document.title)).toEqual(headSnapshot(baked.head, baked.title));
		expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://cjournois.com/fr');
	});

	it('should make the client head of a view match its baked head and keep it out of the index', () => {
		process.env.VITE_SITE_URL = 'https://cjournois.com';
		const viewOptions = { ...options, view: 'architect' };
		const baked = new JSDOM(
			`<html><head>${resumeHeadToHtml(buildResumeHead(resumeData, { origin: 'https://cjournois.com', ...viewOptions }))}</head></html>`,
		).window.document;

		applyResumeSeo(resumeData, { schemaLanguage: 'fr-FR', ...viewOptions });

		expect(headSnapshot(document.head, document.title)).toEqual(headSnapshot(baked.head, baked.title));
		const robots = (doc: Document) => doc.querySelector('meta[name="robots"]')?.getAttribute('content');
		expect(robots(document)).toBe('noindex');
		expect(robots(baked)).toBe('noindex');
		expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
			'https://cjournois.com/fr/architect',
		);
		expect(document.querySelectorAll('link[rel="alternate"]')).toHaveLength(0);
	});

	it('should fall back to the page origin when no site URL is configured', () => {
		delete process.env.VITE_SITE_URL;

		applyResumeSeo(resumeData, { schemaLanguage: 'fr-FR', ...options });

		expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
			'https://resume.example.com/assets/og-image.png',
		);
	});

	it('should escape every character that could break out of an attribute', () => {
		const head = buildResumeHead(
			{ name: `<A&B>`, about: `"x"`, summary: `it's` },
			{ origin: 'https://cv.example.org', locale: 'en', locales: ['en'], defaultLocale: 'en' },
		);

		const html = resumeHeadToHtml(head, '');

		expect(html).toContain('<title>&lt;A&amp;B&gt; | &quot;x&quot;</title>');
		expect(html).toContain('<meta name="description" content="it&#39;s" />');
	});
});
