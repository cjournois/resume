import { describe, expect, it } from 'bun:test';
import { generateProfilePageStructuredData, type ProfileSource } from '@/util/seo';

const profile: ProfileSource = {
	name: 'Jane Doe',
	initials: 'JD',
	location: 'Paris',
	about: 'Engineer',
	summary: '',
	avatarUrl: 'https://example.com/avatar.png',
	personalWebsiteUrl: 'https://example.com',
	contact: {
		email: 'jane@example.com',
		tel: '+33000000000',
		social: [
			{ name: 'Forgejo (self-hosted)', url: 'https://git.example.com/jane', icon: 'forgejo' },
			{ name: 'GitHub', url: 'https://github.com/jane', icon: 'github' },
		],
	},
	education: [
		{ school: 'School', degree: 'CS', start: '2015', end: '2020' },
		{ school: 'Hidden School', degree: 'CS', start: '2010', end: '2012', hidden: true },
	],
	work: [],
	skills: [{ section: 'Languages', items: [{ name: 'TypeScript' }, { name: 'Node.js' }, 'bad'] }, 'Rust', 7],
};

const job = {
	company: 'Acme',
	url: 'https://acme.example',
	badges: [],
	title: 'Staff Engineer',
	start: '2022',
	end: null,
	summary: 'Summary',
	achievements: [],
};

describe('generateProfilePageStructuredData', () => {
	it('should describe the page as a ProfilePage about one Person linked to every profile', () => {
		const page = generateProfilePageStructuredData(profile, 'https://example.com/en', 'en-US');

		expect(page).toMatchObject({
			'@context': 'https://schema.org',
			'@type': 'ProfilePage',
			url: 'https://example.com/en',
			inLanguage: 'en-US',
			mainEntity: {
				'@type': 'Person',
				name: 'Jane Doe',
				description: 'Engineer',
				jobTitle: 'Engineer',
				email: 'jane@example.com',
				sameAs: ['https://git.example.com/jane', 'https://github.com/jane'],
				alumniOf: [{ '@type': 'EducationalOrganization', name: 'School' }],
				knowsAbout: ['TypeScript', 'Node.js', 'Rust'],
			},
		});
		expect(page.mainEntity.worksFor).toBeUndefined();
	});

	it('should name the first visible employer and skip hidden jobs', () => {
		const work = [
			{ ...job, id: 'secret', company: 'Secret', hidden: true },
			{ ...job, id: 'acme' },
		];

		const person = generateProfilePageStructuredData(
			{ ...profile, work },
			'https://example.com/en',
			'en-US',
		).mainEntity;

		expect(person.worksFor).toEqual({ '@type': 'Organization', name: 'Acme', url: 'https://acme.example' });
	});

	it('should omit knowsAbout and email when the resume has neither', () => {
		const person = generateProfilePageStructuredData(
			{ ...profile, skills: undefined, contact: { ...profile.contact, email: '' } },
			'https://example.com/en',
			'en-US',
		).mainEntity;

		expect(person.knowsAbout).toBeUndefined();
		expect(person.email).toBeUndefined();
	});
});
