import { afterAll, beforeEach, describe, expect, it } from 'bun:test';
import { applyResumeSeo } from '@/util/seo/index';
import type { ResumeData } from '@/util/types';
import { mockResumeUi } from './mock-resume-ui';

const resumeData: ResumeData = {
	name: 'Corentin Journois',
	initials: 'CJ',
	location: 'Rouen',
	locationLink: 'https://www.google.com/maps/place/rouen',
	about: 'Technical Architect',
	summary: 'Technical Architect focused on DevOps and AI platform architecture.',
	avatarUrl: 'https://avatars.githubusercontent.com/u/44445341?v=4',
	personalWebsiteUrl: 'https://cjournois.com',
	contact: {
		email: 'contact@cjournois.com',
		tel: '+33768212580',
		social: [{ name: 'GitHub', url: 'https://github.com/cjournois', icon: 'github' }],
	},
	education: [{ school: 'CESI', degree: "Master's Degree, IT", start: '2019', end: '2022' }],
	work: [
		{
			id: 'assist-evolution',
			company: 'Assist Evolution',
			url: 'https://assist-evolution.com/',
			badges: ['Contract'],
			title: 'Technical Architect',
			start: 'Jan 2023',
			end: null,
			summary: 'Architecture leadership and delivery.',
			achievements: ['Led architecture decisions across multiple projects.'],
			skills: ['TypeScript', 'Node.js'],
		},
	],
	skills: [{ section: 'Languages', items: [{ name: 'TypeScript' }] }],
	sideProjects: [{ id: 'resume', title: 'Resume', skills: ['React'], description: 'Professional resume website' }],
	ui: mockResumeUi,
};

const baseSeoOptions = {
	locale: 'en',
	locales: ['en', 'fr'] as const,
	defaultLocale: 'en',
} as const;

describe('applyResumeSeo', () => {
	const originalSiteUrl = process.env.VITE_SITE_URL;

	beforeEach(() => {
		process.env.VITE_SITE_URL = 'https://resume.example.com';
		document.head.innerHTML = '';
		document.title = '';
	});

	afterAll(() => {
		if (originalSiteUrl === undefined) {
			delete process.env.VITE_SITE_URL;
		} else {
			process.env.VITE_SITE_URL = originalSiteUrl;
		}
	});

	it('should set document title, description, Open Graph, Twitter, and canonical tags', () => {
		applyResumeSeo(resumeData, baseSeoOptions);

		expect(document.title).toBe('Corentin Journois | Technical Architect');
		expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
			'Technical Architect focused on DevOps',
		);
		expect(document.querySelector('meta[name="author"]')?.getAttribute('content')).toBe('Corentin Journois');
		expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(document.title);
		expect(document.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toBe(document.title);
		expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
			'https://resume.example.com/en',
		);
		expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
			'https://resume.example.com/assets/og-image.png',
		);
		expect(document.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('en_US');
		expect(document.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe('summary_large_image');
		expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://resume.example.com/en');
		expect(document.querySelector('meta[name="keywords"]')).toBeNull();
	});

	it('should add hreflang alternates including x-default', () => {
		applyResumeSeo(resumeData, baseSeoOptions);

		const alternates = [...document.head.querySelectorAll('link[rel="alternate"][hreflang]')].map((el) => ({
			hreflang: el.getAttribute('hreflang'),
			href: el.getAttribute('href'),
		}));

		const expectedSubset: { hreflang: string | null; href: string | null }[] = [
			{ hreflang: 'en', href: 'https://resume.example.com/en' },
			{ hreflang: 'fr', href: 'https://resume.example.com/fr' },
			{ hreflang: 'x-default', href: 'https://resume.example.com/en' },
		];
		expect(alternates).toEqual(expect.arrayContaining(expectedSubset) as unknown as typeof alternates);
		expect(alternates).toHaveLength(3);
	});

	it('should leave the JSON-LD baked into the page alone', () => {
		document.head.innerHTML = '<script type="application/ld+json" data-seo>{"@type":"ProfilePage"}</script>';

		applyResumeSeo(resumeData, baseSeoOptions);

		const scripts = document.querySelectorAll('script[type="application/ld+json"]');
		expect(scripts).toHaveLength(1);
		expect(scripts[0]?.textContent).toBe('{"@type":"ProfilePage"}');
	});

	it('should point og:image and twitter:image at the shared card, not the avatar', () => {
		applyResumeSeo({ ...resumeData, avatarUrl: '/avatar.png' }, baseSeoOptions);
		for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
			expect(document.querySelector(selector)?.getAttribute('content')).toBe(
				'https://resume.example.com/assets/og-image.png',
			);
		}
	});

	it('should emit og:locale:alternate for non-primary locales', () => {
		applyResumeSeo(resumeData, {
			...baseSeoOptions,
			locale: 'en',
			locales: ['en', 'fr', 'ko'],
		});
		const alternates = document.head.querySelectorAll('meta[property="og:locale:alternate"]');
		expect(alternates.length).toBe(2);
	});

	it('should replace prior hreflang links when applyResumeSeo runs again', () => {
		applyResumeSeo(resumeData, baseSeoOptions);
		applyResumeSeo(resumeData, baseSeoOptions);

		const alternates = document.head.querySelectorAll('link[rel="alternate"][hreflang]');
		expect(alternates.length).toBe(3);
	});
});
