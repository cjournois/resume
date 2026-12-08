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
