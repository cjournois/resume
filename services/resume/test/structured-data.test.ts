import { describe, expect, it } from 'bun:test';
import { generateResumeStructuredData, generateWebPageStructuredData } from '@/util/seo';
import type { ResumeData } from '@/util/types';
import { mockResumeUi } from './mock-resume-ui';

const baseResumeData: ResumeData = {
	name: 'Jane Doe',
	initials: 'JD',
	location: 'Paris',
	locationLink: 'https://maps.example/paris',
	about: 'Engineer',
	summary: '',
	avatarUrl: 'https://example.com/avatar.png',
	personalWebsiteUrl: 'https://example.com',
	contact: {
		email: 'jane@example.com',
		tel: '+33000000000',
		social: [{ name: 'GitHub', url: 'https://github.com/jane', icon: 'github' }],
	},
	education: [{ school: 'School', degree: 'CS', start: '2015', end: '2020' }],
	work: [],
	skills: [
		{
			section: 'Languages',
			items: [{ name: 'TypeScript' }, { name: 'Node.js' }],
		},
	],
	sideProjects: [{ id: 'portfolio', title: 'Portfolio', skills: ['React'], description: 'A website' }],
	ui: mockResumeUi,
};

describe('structured data generators', () => {
	it('should omit worksFor in Person JSON-LD when there is no work history', () => {
		const person = generateWebPageStructuredData(baseResumeData, 'en-US').mainEntity;
		expect(person.worksFor).toBeUndefined();
		expect(person).toMatchObject({ jobTitle: 'Engineer' });
		expect(person.knowsAbout).toEqual(['TypeScript', 'Node.js']);
	});

	it('should include employer Organization and WebSite entities when work exists', () => {
		const resumeData: ResumeData = {
			...baseResumeData,
			work: [
				{
					id: 'acme',
					company: 'Acme',
					url: 'https://acme.example',
					badges: [],
					title: 'Staff Engineer',
					start: '2022',
					end: null,
					summary: 'Summary',
					achievements: ['A'],
				},
			],
		};

		const webPage = generateWebPageStructuredData(resumeData, 'fr-FR');
		const person = webPage.mainEntity;
		const resume = generateResumeStructuredData(resumeData);

		expect(person.worksFor).toMatchObject({ name: 'Acme', url: 'https://acme.example' });
		expect(person).toMatchObject({ jobTitle: 'Staff Engineer' });
		expect(webPage.inLanguage).toBe('fr-FR');
		expect(webPage.description).toBe('Engineer');
		expect(webPage.mainEntity).toMatchObject({ name: 'Jane Doe' });
		expect(resume.description).toContain('Engineer');
		expect(resume.description).toContain('Professional resume and portfolio');
	});
});
