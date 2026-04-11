import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyResumeSeo } from '@/util/seo';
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
	education: [{ school: 'CESI', degree: 'Master\'s Degree, IT', start: '2019', end: '2022' }],
	work: [
		{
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
	sideProjects: [{ title: 'Resume', skills: ['React'], description: 'Professional resume website' }],
	ui: mockResumeUi,
};

const baseSeoOptions = {
	schemaLanguage: 'en-US',
	locale: 'en',
	locales: ['en', 'fr'] as const,
	defaultLocale: 'en',
} as const;

describe('applyResumeSeo', () => {
	beforeEach(() => {
		vi.stubEnv('VITE_SITE_URL', 'https://resume.example.com');
		document.head.innerHTML = '';
		document.title = '';
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('sets fixed title and key meta tags', () => {
		applyResumeSeo(resumeData, baseSeoOptions);

		expect(document.title).toBe('C. Journois | Portfolio');
		expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
			'Technical Architect focused on DevOps',
		);
		expect(document.querySelector('meta[name="author"]')?.getAttribute('content')).toBe('Corentin Journois');
		expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
			'C. Journois | Portfolio',
		);
		expect(document.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toBe(
			'C. Journois | Portfolio',
		);
		expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
			'https://resume.example.com/en',
		);
		expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
			resumeData.avatarUrl,
		);
		expect(document.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('en_US');
		expect(document.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe(
			'summary_large_image',
		);
		expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
			'https://resume.example.com/en',
		);
		expect(document.querySelector('meta[name="keywords"]')).toBeNull();
	});

	it('adds hreflang alternates and x-default', () => {
		applyResumeSeo(resumeData, baseSeoOptions);

		const alternates = [...document.head.querySelectorAll('link[rel="alternate"][hreflang]')].map((el) => ({
			hreflang: el.getAttribute('hreflang'),
			href: el.getAttribute('href'),
		}));

		expect(alternates).toEqual(
			expect.arrayContaining([
				{ hreflang: 'en', href: 'https://resume.example.com/en' },
				{ hreflang: 'fr', href: 'https://resume.example.com/fr' },
				{ hreflang: 'x-default', href: 'https://resume.example.com/en' },
			]),
		);
		expect(alternates).toHaveLength(3);
	});

	it('injects structured data scripts', () => {
		applyResumeSeo(resumeData, baseSeoOptions);

		expect(document.querySelector('script#resume-structured-data')).not.toBeNull();
		expect(document.querySelector('script#webpage-structured-data')).not.toBeNull();
	});

	it('uses site favicon when avatar URL is relative', () => {
		applyResumeSeo(
			{ ...resumeData, avatarUrl: '/avatar.png' },
			baseSeoOptions,
		);
		expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
			'https://resume.example.com/favicon.svg',
		);
	});

	it('adds og:locale:alternate for extra locales', () => {
		applyResumeSeo(resumeData, {
			...baseSeoOptions,
			locale: 'en',
			locales: ['en', 'fr', 'ko'],
		});
		const alternates = document.head.querySelectorAll('meta[property="og:locale:alternate"]');
		expect(alternates.length).toBe(2);
	});
});
