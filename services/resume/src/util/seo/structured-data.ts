import { type ProfilePage, profilePage } from '@cjournois/vite-seo-ts';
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

export function generateProfilePageStructuredData(
	resume: ProfileSource,
	pageUrl: string,
	inLanguage: string,
): ProfilePage {
	const current = resume.work.find((job) => !job.hidden);

	return profilePage({
		url: pageUrl,
		inLanguage,
		mainEntity: {
			name: resume.name,
			alternateName: resume.initials,
			description: primaryResumeSummary(resume),
			jobTitle: resume.about,
			url: resume.personalWebsiteUrl,
			image: resume.avatarUrl,
			...(resume.contact.email ? { email: resume.contact.email } : {}),
			address: resume.location,
			...(current ? { worksFor: { name: current.company, url: current.url } } : {}),
			alumniOf: resume.education.filter((edu) => !edu.hidden).map((edu) => edu.school),
			sameAs: resume.contact.social.map((social) => social.url),
			knowsAbout: knowsAbout(resume.skills),
		},
	});
}
