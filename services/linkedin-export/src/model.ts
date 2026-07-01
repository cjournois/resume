/** Maps the resume file to the values we want LinkedIn to hold. Pure — no I/O. */

import { type Locale, type ResumeFile, type SideProject, type WorkEntry } from './resume.ts';

/** Word for an open-ended (current) role's end date, per locale. */
const PRESENT: Record<Locale, string> = { en: 'Present', fr: 'Présent' };

export interface DesiredExperience {
	title: string;
	company: string;
	dateRange: string;
	description: string;
	skills: string[];
}

export interface DesiredEducation {
	school: string;
	degree: string;
	dateRange: string;
}

export interface DesiredProject {
	name: string;
	dateRange: string;
	description: string;
	skills: string[];
	url: string | null;
}

export interface DesiredProfile {
	headline: string;
	about: string;
	experience: DesiredExperience[];
	education: DesiredEducation[];
	skills: string[];
	projects: DesiredProject[];
}

function dateRange(start: string, end: string | null, present: string): string {
	return `${start} – ${end ?? present}`;
}

/** LinkedIn has one description box per role; fold our achievements into it as bullets. */
function workDescription(w: WorkEntry): string {
	const parts = [w.description];
	if (w.achievements.length > 0) {
		parts.push(w.achievements.map((a) => `• ${a}`).join('\n'));
	}
	return parts.join('\n\n');
}

function unique(values: string[]): string[] {
	return [...new Set(values)];
}

function project(p: SideProject, present: string): DesiredProject {
	return {
		name: p.title,
		dateRange: p.start ? dateRange(p.start, p.end ?? null, present) : '',
		description: p.description,
		skills: p.skills,
		url: p.url ?? null,
	};
}

export function buildDesired(resume: ResumeFile, locale: Locale): DesiredProfile {
	const present = PRESENT[locale];
	return {
		headline: resume.about,
		about: resume.summary,
		experience: resume.work.map((w) => ({
			title: w.title,
			company: w.company,
			dateRange: dateRange(w.start, w.end, present),
			description: workDescription(w),
			skills: w.skills ?? [],
		})),
		education: resume.education.map((e) => ({
			school: e.school,
			degree: e.degree,
			dateRange: dateRange(e.start, e.end, present),
		})),
		// Top-level skills first, then any role-specific skills not already covered.
		skills: unique([...resume.skills, ...resume.work.flatMap((w) => w.skills ?? [])]),
		// Hidden projects are kept off the public resume, so keep them out of the export too.
		projects: resume.sideProjects.filter((p) => !p.hidden).map((p) => project(p, present)),
	};
}
