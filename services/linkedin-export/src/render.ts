/** Formats the resume-derived profile into paste-ready text blocks, one per LinkedIn field. */

import { type DesiredProfile, type DesiredExperience, type DesiredEducation } from './model.ts';

export const SECTIONS = ['headline', 'about', 'experience', 'education', 'skills'] as const;
export type Section = (typeof SECTIONS)[number];

function header(title: string): string {
	return `──────── ${title} ────────`;
}

function experienceBlock(e: DesiredExperience): string {
	const lines = [`${e.title} — ${e.company}`, e.dateRange, '', e.description];
	if (e.skills.length > 0) {lines.push('', `Skills: ${e.skills.join(', ')}`);}
	return lines.join('\n');
}

function educationBlock(e: DesiredEducation): string {
	return `${e.degree} — ${e.school}\n${e.dateRange}`;
}

// Keyed by Section, so adding a section without a renderer is a type error.
const RENDERERS: Record<Section, (p: DesiredProfile) => string> = {
	headline: (p) => `${header('HEADLINE')}\n${p.headline}`,
	about: (p) => `${header('ABOUT')}\n${p.about}`,
	experience: (p) => `${header('EXPERIENCE')}\n${p.experience.map(experienceBlock).join('\n\n· · ·\n\n')}`,
	education: (p) => `${header('EDUCATION')}\n${p.education.map(educationBlock).join('\n\n')}`,
	skills: (p) => `${header('SKILLS')}\n${p.skills.join(', ')}`,
};

export function render(sections: readonly Section[], p: DesiredProfile): string {
	return sections.map((s) => RENDERERS[s](p)).join('\n\n');
}
