import type { ResumeData, ResumeMasterData, SkillsCategoryMap } from '@/util/types';

export type ResumeDataSource = Omit<ResumeData, 'skills'> & { skills?: unknown };

export function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

export function assertResumeDataShape(data: unknown): asserts data is ResumeDataSource {
	if (!isObject(data)) {
		throw new Error('Resume data is not an object');
	}

	if (typeof data.name !== 'string' || typeof data.about !== 'string') {
		throw new Error('Resume data is missing required top-level fields');
	}

	if (!isObject(data.contact) || !Array.isArray(data.work) || !Array.isArray(data.sideProjects)) {
		throw new Error('Resume data is missing required collections');
	}

	assertEntryIds([...data.work, ...data.sideProjects]);
	assertResumeLinkedIn(data);
}

const ENTRY_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function assertEntryIds(entries: unknown[]): void {
	const seen = new Set<string>();
	for (const entry of entries) {
		const id = isObject(entry) ? entry.id : undefined;
		if (typeof id !== 'string' || !ENTRY_ID.test(id)) {
			throw new Error(`Resume data has a work or side project entry without a kebab-case id: ${JSON.stringify(id)}`);
		}
		if (seen.has(id)) {
			throw new Error(`Resume data has a duplicate entry id: ${id}`);
		}
		seen.add(id);
	}
}

const LINKEDIN_PAGE = /^\/(company|school)\/[^/]+\/$/;
const LINKEDIN_FOLLOW_PAGE = /^\/(company|school|showcase|groups)\/[^/]+\/$/;
const MAX_LINKEDIN_SKILLS = 100;
const MAX_LINKEDIN_TOP_SKILLS = 5;

function assertResumeLinkedIn(data: Record<string, unknown>): void {
	for (const entry of [...asArray(data.work), ...asArray(data.education)]) {
		if (isObject(entry) && entry.linkedin !== undefined) {
			assertLinkedInPage(entry.linkedin);
		}
	}
	for (const entry of asArray(data.sideProjects)) {
		if (isObject(entry) && entry.linkedin !== undefined) {
			assertProjectLinkedIn(entry.linkedin, entry.id);
		}
	}
	if (data.linkedin !== undefined) {
		assertLinkedInSkills(data.linkedin);
	}
}

function asArray(value: unknown): unknown[] {
	return Array.isArray(value) ? value : [];
}

function assertLinkedInPage(raw: unknown): void {
	if (!isObject(raw) || typeof raw.page !== 'string' || !LINKEDIN_PAGE.test(raw.page)) {
		throw new Error(
			`Resume data has a linkedin.page that is not /company/<slug>/ or /school/<slug>/: ${JSON.stringify(isObject(raw) ? raw.page : raw)}`,
		);
	}
	if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
		throw new Error(`Resume data has a linkedin entry without a name: ${raw.page}`);
	}
}

function assertProjectLinkedIn(raw: unknown, id: unknown): void {
	if (!isObject(raw)) {
		throw new Error(`Resume data side project ${String(id)} has a linkedin that is not an object`);
	}
	if (raw.image === undefined) {
		return;
	}
	const image = new RegExp(`^/assets/projects/${String(id)}\\.[a-z0-9]+$`);
	if (typeof raw.image !== 'string' || !image.test(raw.image)) {
		throw new Error(
			`Resume data side project ${String(id)} has a linkedin.image outside /assets/projects/${String(id)}.<ext>: ${JSON.stringify(raw.image)}`,
		);
	}
}

function assertLinkedInSkills(raw: unknown): void {
	if (!isObject(raw) || !isStringList(raw.skills) || !isStringList(raw.topSkills)) {
		throw new Error('Resume data linkedin must hold skills and topSkills string lists');
	}
	const { skills, topSkills } = raw;
	if (skills.length === 0 || skills.length > MAX_LINKEDIN_SKILLS) {
		throw new Error(`Resume data linkedin.skills must hold 1 to ${MAX_LINKEDIN_SKILLS} skills, got ${skills.length}`);
	}
	if (new Set(skills).size !== skills.length) {
		throw new Error('Resume data linkedin.skills has a duplicate skill');
	}
	if (topSkills.length > MAX_LINKEDIN_TOP_SKILLS) {
		throw new Error(`Resume data linkedin.topSkills must hold at most ${MAX_LINKEDIN_TOP_SKILLS} skills`);
	}
	const missing = topSkills.find((skill) => !skills.includes(skill));
	if (missing !== undefined) {
		throw new Error(`Resume data linkedin.topSkills names a skill missing from linkedin.skills: ${missing}`);
	}
	if (raw.follow !== undefined) {
		assertLinkedInFollow(raw.follow);
	}
}

function assertLinkedInFollow(raw: unknown): void {
	if (!Array.isArray(raw)) {
		throw new Error('Resume data linkedin.follow must be a list');
	}
	for (const entry of raw) {
		if (!isObject(entry) || typeof entry.page !== 'string' || !LINKEDIN_FOLLOW_PAGE.test(entry.page)) {
			throw new Error(
				`Resume data linkedin.follow has a page that is not /company/, /school/, /showcase/ or /groups/: ${JSON.stringify(isObject(entry) ? entry.page : entry)}`,
			);
		}
		if (typeof entry.name !== 'string' || entry.name.trim().length === 0) {
			throw new Error(`Resume data linkedin.follow has an entry without a name: ${entry.page}`);
		}
	}
	const pages = raw.map((entry) => (entry as { page: string }).page);
	if (new Set(pages).size !== pages.length) {
		throw new Error('Resume data linkedin.follow lists a page twice');
	}
}

function isStringList(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0);
}

export function assertSkillsCategoryMapShape(data: unknown): asserts data is SkillsCategoryMap[] {
	if (!Array.isArray(data)) {
		throw new Error('Skills category map is not an array');
	}

	for (const entry of data) {
		if (!isObject(entry) || typeof entry.section !== 'string' || !Array.isArray(entry.skills)) {
			throw new Error('Skills category map has an invalid entry');
		}
	}
}

export function assertMasterdataShape(data: unknown): asserts data is ResumeMasterData {
	if (!isObject(data) || !isObject(data.default) || !isObject(data.options) || !isObject(data.options.skills)) {
		throw new Error('Masterdata is missing required sections');
	}

	if (typeof data.default.locale !== 'string' || data.default.locale.length === 0) {
		throw new Error('Masterdata default.locale is invalid');
	}

	if (typeof data.default.showSkillsDetails !== 'boolean') {
		throw new Error('Masterdata default.showSkillsDetails is invalid');
	}

	const theme = data.default.theme;
	if (theme !== 'light' && theme !== 'dark' && theme !== 'system') {
		throw new Error('Masterdata default.theme is invalid');
	}

	const { skills } = data.options;
	if (typeof skills.minScore !== 'number' || typeof skills.maxItemsPerCategory !== 'number') {
		throw new Error('Masterdata options.skills config is invalid');
	}
}

export function assertManualSkillsShape(data: unknown): asserts data is ResumeData['skills'] {
	if (!Array.isArray(data)) {
		throw new Error('Resume manual skills must be an array');
	}

	for (const section of data) {
		if (!isObject(section) || typeof section.section !== 'string' || !Array.isArray(section.items)) {
			throw new Error('Resume manual skills has an invalid section');
		}

		for (const item of section.items) {
			if (!isObject(item) || typeof item.name !== 'string') {
				throw new Error('Resume manual skills has an invalid item');
			}
		}
	}
}
