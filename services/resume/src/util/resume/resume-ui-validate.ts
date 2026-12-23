import type { ResumeUiStrings } from '@/util/types';
import { isObject } from './resume-skills-validate';

type ValueKind = 'string' | 'boolean' | 'string[]';
type SectionSpec<T> = {
	readonly [K in keyof T]-?: T[K] extends string[] ? 'string[]' : T[K] extends boolean ? 'boolean' : 'string';
};
type UiSpec = { readonly [S in keyof ResumeUiStrings]-?: SectionSpec<ResumeUiStrings[S]> };

const SECTION_TITLE_ONLY = { sectionTitle: 'string' } as const;

const UI_SPEC: UiSpec = {
	page: { loadError: 'string', loading: 'string', printTitle: 'string', printAvatar: 'boolean' },
	aria: {
		resumeContent: 'string',
		quickNav: 'string',
		contactLinks: 'string',
		closeDialog: 'string',
		projectTags: 'string',
		projectDescription: 'string',
		skillsBySection: 'string',
		workTechnologies: 'string',
	},
	header: { email: 'string', phone: 'string', avatarAlt: 'string' },
	summary: SECTION_TITLE_ONLY,
	period: { present: 'string' },
	skills: SECTION_TITLE_ONLY,
	education: SECTION_TITLE_ONLY,
	languages: SECTION_TITLE_ONLY,
	work: { sectionTitle: 'string', companyWebsiteAria: 'string' },
	sideProjects: { sectionTitle: 'string', linkOpensNewTab: 'string' },
	command: {
		kbdPress: 'string',
		kbdToOpen: 'string',
		openMenuAria: 'string',
		searchPlaceholder: 'string',
		empty: 'string',
		groupActions: 'string',
		groupLinks: 'string',
		groupSettings: 'string',
		print: 'string',
		theme: 'string',
		themeLight: 'string',
		themeDark: 'string',
		language: 'string',
		profile: 'string',
		profileFull: 'string',
		skillsShowDetails: 'string',
		skillsHideDetails: 'string',
	},
	commandKeywords: { print: 'string[]', theme: 'string[]', language: 'string[]', profile: 'string[]' },
};

function requireUiRecord(raw: unknown, section: string): Record<string, unknown> {
	if (!isObject(raw)) {
		throw new Error(`ui.json: ${section} must be an object`);
	}
	return raw;
}

function hasKind(value: unknown, kind: ValueKind): boolean {
	if (kind === 'string[]') {
		return Array.isArray(value) && value.every((item) => typeof item === 'string');
	}
	return typeof value === kind;
}

function parseSection(
	raw: unknown,
	section: string,
	spec: Readonly<Record<string, ValueKind>>,
): Record<string, unknown> {
	const record = requireUiRecord(raw, section);
	const parsed: Record<string, unknown> = {};
	for (const [key, kind] of Object.entries(spec)) {
		const value = record[key];
		if (!hasKind(value, kind)) {
			throw new Error(`ui.json: expected ${kind} at "${key}"`);
		}
		parsed[key] = value;
	}
	return parsed;
}

export function assertResumeUiPayload(raw: unknown): ResumeUiStrings {
	const root = requireUiRecord(raw, 'root');
	const parsed: Record<string, unknown> = {};
	for (const [section, spec] of Object.entries(UI_SPEC)) {
		parsed[section] = parseSection(root[section], section, spec);
	}
	return parsed as unknown as ResumeUiStrings;
}
