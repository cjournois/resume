import { primaryResumeSummary } from '@/util/resume';
import type { ResumeData } from '@/util/types';

function generatePersonStructuredData(resumeData: ResumeData) {
	const description = primaryResumeSummary(resumeData);

	return {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: resumeData.name,
		alternateName: resumeData.initials,
		description,
		url: resumeData.personalWebsiteUrl,
		image: resumeData.avatarUrl,
		sameAs: resumeData.contact.social.map((social) => social.url),
		address: {
			'@type': 'Place',
			name: resumeData.location,
		},
		contactPoint: {
			'@type': 'ContactPoint',
			email: resumeData.contact.email,
			telephone: resumeData.contact.tel,
			contactType: 'personal',
		},
		jobTitle: resumeData.work.length > 0 ? resumeData.work[0].title : resumeData.about,
		worksFor:
			resumeData.work.length > 0
				? {
					'@type': 'Organization',
					name: resumeData.work[0].company,
					url: resumeData.work[0].url,
				}
				: undefined,
		alumniOf: resumeData.education.map((edu) => ({
			'@type': 'EducationalOrganization',
			name: edu.school,
		})),
		hasOccupation: resumeData.work.map((job) => ({
			'@type': 'Occupation',
			name: job.title,
			occupationLocation: {
				'@type': 'Place',
				name: resumeData.location,
			},
			occupationalCategory: 'Software Engineering',
			estimatedSalary: {
				'@type': 'MonetaryAmountDistribution',
				name: 'Professional software engineer',
			},
		})),
		knowsAbout: resumeData.skills.flatMap((skillSection) =>
			skillSection.items.map((skillItem) => skillItem.name),
		),
	};
}

export function generateWebPageStructuredData(resumeData: ResumeData, inLanguage: string) {
	const websiteUrl = resumeData.personalWebsiteUrl;
	const description = primaryResumeSummary(resumeData);

	return {
		'@context': 'https://schema.org',
		'@type': 'WebPage',
		name: `${resumeData.name} - Resume`,
		description,
		url: websiteUrl,
		inLanguage,
		isPartOf: {
			'@type': 'WebSite',
			name: `${resumeData.name}'s Professional Resume`,
			url: websiteUrl,
		},
		about: {
			'@type': 'Person',
			name: resumeData.name,
		},
		mainEntity: generatePersonStructuredData(resumeData),
	};
}

export function generateResumeStructuredData(resumeData: ResumeData) {
	const person = generatePersonStructuredData(resumeData);
	const websiteUrl = resumeData.personalWebsiteUrl;
	const body = primaryResumeSummary(resumeData);

	return {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		mainEntity: person,
		about: person,
		name: `${resumeData.name} - Professional Resume`,
		description: `Professional resume and portfolio of ${resumeData.name}. ${body}`,
		url: websiteUrl,
	};
}
