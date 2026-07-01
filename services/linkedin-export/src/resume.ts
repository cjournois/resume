// We model the on-disk file shape, NOT the resume app's runtime `ResumeData`
// (services/resume/src/util/types.ts): that type merges ui/masterdata and renames
// `work[].description` -> `summary`. We read the raw file, so we mirror raw fields here.

import { join } from 'node:path';

export type Locale = 'en' | 'fr';

export interface WorkEntry {
	company: string;
	url: string;
	badges: string[];
	title: string;
	start: string;
	end: string | null;
	description: string;
	achievements: string[];
	skills?: string[];
}

export interface EducationEntry {
	school: string;
	degree: string;
	start: string;
	end: string;
}

export interface SideProject {
	title: string;
	description: string;
	skills: string[];
	url?: string | null;
	start?: string;
	end?: string | null;
	hidden?: boolean;
}

export interface ResumeFile {
	name: string;
	about: string;
	summary: string;
	contact: {
		social: { name: string; url: string; icon: string }[];
	};
	education: EducationEntry[];
	work: WorkEntry[];
	skills: string[];
	sideProjects: SideProject[];
}

export function resumeDataPath(locale: Locale): string {
	// services/linkedin-export/src -> services/resume/public/data/<locale>/resume.json
	return join(import.meta.dir, '..', '..', 'resume', 'public', 'data', locale, 'resume.json');
}

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) {
		throw new Error(`Invalid resume data: ${message}`);
	}
}

/**
 * Validate only the fields the sync depends on. Intentionally narrow — a missing
 * `summary` should fail loudly here rather than surface as an empty LinkedIn field.
 */
function validate(data: unknown, source: string): ResumeFile {
	assert(data && typeof data === 'object', `${source} is not an object`);
	const d = data as Record<string, unknown>;

	assert(typeof d.about === 'string' && d.about.length > 0, `${source}: missing "about"`);
	assert(typeof d.summary === 'string' && d.summary.length > 0, `${source}: missing "summary"`);
	assert(Array.isArray(d.work), `${source}: "work" must be an array`);
	assert(Array.isArray(d.education), `${source}: "education" must be an array`);
	assert(Array.isArray(d.skills), `${source}: "skills" must be an array`);
	assert(Array.isArray(d.sideProjects), `${source}: "sideProjects" must be an array`);

	for (const [i, raw] of (d.work as unknown[]).entries()) {
		const w = raw as Record<string, unknown>;
		assert(typeof w.company === 'string', `${source}: work[${String(i)}].company`);
		assert(typeof w.title === 'string', `${source}: work[${String(i)}].title`);
		assert(typeof w.start === 'string', `${source}: work[${String(i)}].start`);
		assert(typeof w.description === 'string', `${source}: work[${String(i)}].description`);
		assert(Array.isArray(w.achievements), `${source}: work[${String(i)}].achievements`);
	}

	for (const [i, raw] of (d.sideProjects as unknown[]).entries()) {
		const p = raw as Record<string, unknown>;
		assert(typeof p.title === 'string', `${source}: sideProjects[${String(i)}].title`);
		assert(typeof p.description === 'string', `${source}: sideProjects[${String(i)}].description`);
	}

	return d as unknown as ResumeFile;
}

export async function loadResume(locale: Locale): Promise<ResumeFile> {
	const path = resumeDataPath(locale);
	const file = Bun.file(path);
	if (!(await file.exists())) {
		throw new Error(`Resume data not found at ${path}`);
	}
	return validate(await file.json(), `${locale}/resume.json`);
}
