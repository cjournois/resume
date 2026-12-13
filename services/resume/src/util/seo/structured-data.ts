import { primaryResumeSummary } from '../resume/resume-summary';
import type { ResumeData } from '../types';

export type ProfileSource = Pick<
	ResumeData,
	| 'name'
	| 'initials'
	| 'about'
	| 'summary'
	| 'avatarUrl'
	| 'personalWebsiteUrl'
	| 'location'
	| 'contact'
	| 'work'
	| 'education'
> & { readonly skills?: unknown };

function skillName(entry: unknown): string[] {
	if (typeof entry === 'string') {
		return [entry];
	}
	if (typeof entry === 'object' && entry !== null && 'items' in entry && Array.isArray(entry.items)) {
		return entry.items.flatMap((item: unknown) =>
			typeof item === 'object' && item !== null && 'name' in item && typeof item.name === 'string' ? [item.name] : [],
		);
	}
	return [];
}

function knowsAbout(skills: unknown): string[] {
	return Array.isArray(skills) ? [...new Set(skills.flatMap(skillName))] : [];
}

function generatePerson(resume: ProfileSource) {
	const current = resume.work.find((job) => !job.hidden);
	const skills = knowsAbout(resume.skills);

	return {
		'@type': 'Person',
		name: resume.name,
		alternateName: resume.initials,
		description: primaryResumeSummary(resume),
		jobTitle: resume.about,
		url: resume.personalWebsiteUrl,
		image: resume.avatarUrl,
		email: resume.contact.email || undefined,
		sameAs: resume.contact.social.map((social) => social.url),
		address: { '@type': 'Place', name: resume.location },
		worksFor: current ? { '@type': 'Organization', name: current.company, url: current.url } : undefined,
		alumniOf: resume.education
			.filter((edu) => !edu.hidden)
			.map((edu) => ({ '@type': 'EducationalOrganization', name: edu.school })),
		knowsAbout: skills.length > 0 ? skills : undefined,
	};
}

export function generateProfilePageStructuredData(resume: ProfileSource, pageUrl: string, inLanguage: string) {
	return {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		url: pageUrl,
		inLanguage,
		mainEntity: generatePerson(resume),
	};
}
