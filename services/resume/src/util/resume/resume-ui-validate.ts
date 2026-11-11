import type {
	ResumeUiAriaStrings,
	ResumeUiCommandKeywords,
	ResumeUiCommandStrings,
	ResumeUiEducationStrings,
	ResumeUiHeaderStrings,
	ResumeUiLanguagesStrings,
	ResumeUiPageStrings,
	ResumeUiPeriodStrings,
	ResumeUiProjectsStrings,
	ResumeUiSkillsStrings,
	ResumeUiStrings,
	ResumeUiSummaryStrings,
	ResumeUiWorkStrings,
} from '@/util/types';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function requireUiRecord(raw: unknown, section: string): Record<string, unknown> {
	if (!isRecord(raw)) {
		throw new Error(`ui.json: ${section} must be an object`);
	}
	return raw;
}

function parseUiSectionTitleOnly(
	raw: unknown,
	section: 'summary' | 'skills' | 'education' | 'languages',
): { sectionTitle: string } {
	const record = requireUiRecord(raw, section);
	return { sectionTitle: expectString(record, 'sectionTitle') };
}

function expectString(obj: Record<string, unknown>, key: string): string {
	const value = obj[key];
	if (typeof value !== 'string') {
		throw new Error(`ui.json: expected string at "${key}"`);
	}
	return value;
}

function expectStringArray(obj: Record<string, unknown>, key: string): string[] {
	const value = obj[key];
	if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
		throw new Error(`ui.json: expected string[] at "${key}"`);
	}
	return value;
}

function parsePage(raw: unknown): ResumeUiPageStrings {
	const record = requireUiRecord(raw, 'page');
	return {
		loadError: expectString(record, 'loadError'),
		loading: expectString(record, 'loading'),
		printTitle: expectString(record, 'printTitle'),
	};
}

function parseAria(raw: unknown): ResumeUiAriaStrings {
	const record = requireUiRecord(raw, 'aria');
	return {
		resumeContent: expectString(record, 'resumeContent'),
		quickNav: expectString(record, 'quickNav'),
		contactLinks: expectString(record, 'contactLinks'),
		closeDialog: expectString(record, 'closeDialog'),
		projectTags: expectString(record, 'projectTags'),
		projectDescription: expectString(record, 'projectDescription'),
		skillsBySection: expectString(record, 'skillsBySection'),
		workTechnologies: expectString(record, 'workTechnologies'),
	};
}

function parseHeader(raw: unknown): ResumeUiHeaderStrings {
	const record = requireUiRecord(raw, 'header');
	return {
		personalWebsite: expectString(record, 'personalWebsite'),
		email: expectString(record, 'email'),
		phone: expectString(record, 'phone'),
		avatarAlt: expectString(record, 'avatarAlt'),
	};
}

function parseCommand(raw: unknown): ResumeUiCommandStrings {
	const record = requireUiRecord(raw, 'command');
	return {
		kbdPress: expectString(record, 'kbdPress'),
		kbdToOpen: expectString(record, 'kbdToOpen'),
		openMenuAria: expectString(record, 'openMenuAria'),
		searchPlaceholder: expectString(record, 'searchPlaceholder'),
		empty: expectString(record, 'empty'),
		groupActions: expectString(record, 'groupActions'),
		groupLinks: expectString(record, 'groupLinks'),
		groupSettings: expectString(record, 'groupSettings'),
		print: expectString(record, 'print'),
		themeLight: expectString(record, 'themeLight'),
		themeDark: expectString(record, 'themeDark'),
		currentSuffix: expectString(record, 'currentSuffix'),
		languagePrefix: expectString(record, 'languagePrefix'),
		personalWebsite: expectString(record, 'personalWebsite'),
		skillsShowDetails: expectString(record, 'skillsShowDetails'),
		skillsHideDetails: expectString(record, 'skillsHideDetails'),
	};
}

function parseSummary(raw: unknown): ResumeUiSummaryStrings {
	return parseUiSectionTitleOnly(raw, 'summary');
}

function parsePeriod(raw: unknown): ResumeUiPeriodStrings {
	const record = requireUiRecord(raw, 'period');
	return { present: expectString(record, 'present') };
}

function parseSkills(raw: unknown): ResumeUiSkillsStrings {
	return parseUiSectionTitleOnly(raw, 'skills');
}

function parseEducation(raw: unknown): ResumeUiEducationStrings {
	return parseUiSectionTitleOnly(raw, 'education');
}

function parseLanguages(raw: unknown): ResumeUiLanguagesStrings {
	return parseUiSectionTitleOnly(raw, 'languages');
}

function parseWork(raw: unknown): ResumeUiWorkStrings {
	const record = requireUiRecord(raw, 'work');
	return {
		sectionTitle: expectString(record, 'sectionTitle'),
		companyWebsiteAria: expectString(record, 'companyWebsiteAria'),
	};
}

function parseProjects(raw: unknown): ResumeUiProjectsStrings {
	const record = requireUiRecord(raw, 'sideProjects');
	return {
		sectionTitle: expectString(record, 'sectionTitle'),
		linkOpensNewTab: expectString(record, 'linkOpensNewTab'),
	};
}

function parseCommandKeywords(raw: unknown): ResumeUiCommandKeywords {
	const record = requireUiRecord(raw, 'commandKeywords');
	return {
		print: expectStringArray(record, 'print'),
		themeLight: expectStringArray(record, 'themeLight'),
		themeDark: expectStringArray(record, 'themeDark'),
	};
}

export function assertResumeUiPayload(raw: unknown): ResumeUiStrings {
	const root = requireUiRecord(raw, 'root');
	return {
		page: parsePage(root.page),
		aria: parseAria(root.aria),
		header: parseHeader(root.header),
		summary: parseSummary(root.summary),
		period: parsePeriod(root.period),
		skills: parseSkills(root.skills),
		education: parseEducation(root.education),
		languages: parseLanguages(root.languages),
		work: parseWork(root.work),
		sideProjects: parseProjects(root.sideProjects),
		command: parseCommand(root.command),
		commandKeywords: parseCommandKeywords(root.commandKeywords),
	};
}
