import { beforeEach, describe, expect, it, mock } from 'bun:test';
import type { ResumeData } from '@/util/types';
import { mockResumeUi } from './mock-resume-ui';

/** Forces `new URL(canonical)` to fail so OG image resolution uses `personalWebsiteUrl` and `absoluteUrlFromBase` error paths. */
await mock.module(import.meta.resolve('../src/util/seo/canonical-url.ts'), () => ({
	buildResumeCanonicalUrl(): string {
		return '::not-a-valid-canonical::';
	},
}));

const { applyResumeSeo } = await import('@/util/seo/apply-resume-seo');

const resumeData: ResumeData = {
	name: 'Corentin Journois',
	initials: 'CJ',
	location: 'Rouen',
	locationLink: 'https://www.google.com/maps/place/rouen',
	about: 'Technical Architect',
	summary: 'Technical Architect focused on DevOps and AI platform architecture.',
	avatarUrl: '/relative-avatar.png',
	personalWebsiteUrl: 'http://bad url',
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

describe('applyResumeSeo edge cases', () => {
	beforeEach(() => {
		document.head.innerHTML = '';
		document.title = '';
	});

	it('should omit og:image and twitter:image when favicon URL cannot be resolved', () => {
		applyResumeSeo(resumeData, baseSeoOptions);

		expect(document.querySelector('meta[property="og:image"]')).toBeNull();
		expect(document.querySelector('meta[name="twitter:image"]')).toBeNull();
	});
});
