import type { ResumeData, ResumeMasterData, SkillsCategoryMap } from '@/util/types';
import {
	assertManualSkillsShape,
	assertMasterdataShape,
	isObject,
	type ResumeDataSource,
} from './resume-skills-validate';

export { assertResumeDataShape, assertSkillsCategoryMapShape } from './resume-skills-validate';
export type { ResumeDataSource };

const DEFAULT_MASTERDATA: ResumeMasterData = {
	default: {
		locale: 'en',
		theme: 'system',
		showSkillsDetails: false,
	},
	options: {
		skills: {
			minScore: 0,
			maxItemsPerCategory: 999,
		},
	},
};

type SkillSourceKind = 'work' | 'project';
interface SkillStats {
	count: number;
	latestYear: number;
	sourceKinds: Set<SkillSourceKind>;
}

interface SkillAggregation {
	readonly nowYear: number;
	readonly allSkills: Set<string>;
	readonly skillStats: Map<string, SkillStats>;
}

function parseYear(value?: string | null): number | null {
	if (!value) {
		return null;
	}
	const match = value.match(/\b(19|20)\d{2}\b/);
	return match ? Number(match[0]) : null;
}

function resolveSourceYear(nowYear: number, start?: string | null, end?: string | null): number {
	const parsedEnd = parseYear(end);
	if (parsedEnd !== null) {
		return parsedEnd;
	}
	const parsedStart = parseYear(start);
	if (parsedStart !== null) {
		return parsedStart;
	}
	return nowYear;
}

function isFlatStringList(raw: unknown): raw is string[] {
	return Array.isArray(raw) && raw.every((skill) => typeof skill === 'string');
}

function calculateSkillScore(stats: SkillStats, nowYear: number): number {
	const age = Math.max(0, nowYear - stats.latestYear);
	const frequencyScore = Math.round(Math.log2(stats.count + 1) * 22);
	const recencyScore = Math.max(0, 45 - age * 4);
	const diversityScore = stats.sourceKinds.size > 1 ? 10 : 0;
	return frequencyScore + recencyScore + diversityScore;
}

function buildSkillStats(work: ResumeData['work'], sideProjects: ResumeData['sideProjects']): SkillAggregation {
	const nowYear = new Date().getFullYear();
	const allSkills = new Set<string>();
	const skillStats = new Map<string, SkillStats>();

	function trackSkill(skill: string, sourceYear: number, sourceKind: SkillSourceKind): void {
		allSkills.add(skill);
		const previous = skillStats.get(skill);
		if (!previous) {
			skillStats.set(skill, { count: 1, latestYear: sourceYear, sourceKinds: new Set([sourceKind]) });
			return;
		}
		previous.count += 1;
		previous.latestYear = Math.max(previous.latestYear, sourceYear);
		previous.sourceKinds.add(sourceKind);
	}

	for (const experience of work) {
		const sourceYear = resolveSourceYear(nowYear, experience.start, experience.end);
		for (const tech of experience.skills ?? []) {
			trackSkill(tech, sourceYear, 'work');
		}
	}

	for (const project of sideProjects) {
		const sourceYear = resolveSourceYear(nowYear, project.start, project.end);
		for (const tech of project.skills) {
			trackSkill(tech, sourceYear, 'project');
		}
	}

	return { nowYear, allSkills, skillStats };
}

function scoreMapForTrackedSkills(skillStats: Map<string, SkillStats>, nowYear: number): Map<string, number> {
	const scores = new Map<string, number>();
	for (const [name, stats] of skillStats.entries()) {
		scores.set(name, calculateSkillScore(stats, nowYear));
	}
	return scores;
}

function buildSkillsFromExperiencesAndProjects(
	aggregation: SkillAggregation,
	scoreBySkill: Map<string, number>,
	categoryMap: SkillsCategoryMap[],
	masterdata: ResumeMasterData,
): ResumeData['skills'] {
	const { nowYear, allSkills, skillStats } = aggregation;
	const sections: ResumeData['skills'] = [];

	for (const category of categoryMap) {
		const items = category.skills
			.filter((skill) => allSkills.has(skill))
			.filter((skill) => (scoreBySkill.get(skill) ?? 0) >= masterdata.options.skills.minScore)
			.sort((left, right) => {
				const scoreDiff = (scoreBySkill.get(right) ?? 0) - (scoreBySkill.get(left) ?? 0);
				if (scoreDiff !== 0) {
					return scoreDiff;
				}
				return left.localeCompare(right);
			})
			.map((name) => {
				const stats = skillStats.get(name);
				return {
					name,
					stats: {
						count: stats?.count ?? 0,
						latestYear: stats?.latestYear ?? nowYear,
						score: scoreBySkill.get(name) ?? 0,
					},
				};
			})
			.slice(0, masterdata.options.skills.maxItemsPerCategory);

		if (items.length > 0) {
			sections.push({
				section: category.section,
				items,
			});
		}
	}

	return sections;
}

function partitionResumeSkillsInput(raw: unknown): { manual: ResumeData['skills']; flat: string[] } {
	if (!Array.isArray(raw)) {
		return { manual: [], flat: [] };
	}
	if (isFlatStringList(raw)) {
		return { manual: [], flat: raw };
	}
	assertManualSkillsShape(raw);
	return { manual: raw, flat: [] };
}

function normalizeWorkSummaryFields(work: ResumeData['work']): ResumeData['work'] {
	return work.map((item) => {
		const workItem = item as ResumeData['work'][number] & { description?: string };
		if (typeof workItem.summary === 'string') {
			return item;
		}
		if (typeof workItem.description === 'string') {
			return {
				...item,
				summary: workItem.description,
			};
		}
		return {
			...item,
			summary: '',
		};
	});
}

export function mergeMasterdata(masterdataPayload: unknown): ResumeMasterData {
	if (!isObject(masterdataPayload)) {
		assertMasterdataShape(DEFAULT_MASTERDATA);
		return DEFAULT_MASTERDATA;
	}

	const rawDefault = isObject(masterdataPayload.default) ? masterdataPayload.default : undefined;
	const rawOptions = isObject(masterdataPayload.options) ? masterdataPayload.options : undefined;
	const rawOptionsSkills = rawOptions && isObject(rawOptions.skills) ? rawOptions.skills : undefined;

	const themeRaw = rawDefault?.theme;
	const theme: ResumeMasterData['default']['theme'] =
		themeRaw === 'light' || themeRaw === 'dark' || themeRaw === 'system' ? themeRaw : DEFAULT_MASTERDATA.default.theme;

	const rawLocale = rawDefault?.locale;
	const locale: ResumeMasterData['default']['locale'] =
		rawLocale === 'en' || rawLocale === 'fr' ? rawLocale : DEFAULT_MASTERDATA.default.locale;

	const masterdata: ResumeMasterData = {
		default: {
			locale,
			theme,
			showSkillsDetails:
				typeof rawDefault?.showSkillsDetails === 'boolean'
					? rawDefault.showSkillsDetails
					: DEFAULT_MASTERDATA.default.showSkillsDetails,
		},
		options: {
			skills: {
				...DEFAULT_MASTERDATA.options.skills,
				...(rawOptionsSkills ?? {}),
			},
		},
	};
	assertMasterdataShape(masterdata);
	return masterdata;
}

function appendSyntheticManualSkillsProject(
	sideProjects: ResumeData['sideProjects'],
	flatSkills: string[],
): ResumeData['sideProjects'] {
	if (flatSkills.length === 0) {
		return sideProjects;
	}
	return [
		...sideProjects,
		{
			id: 'manual-skills',
			title: 'Manual Skills',
			skills: flatSkills,
			description: '',
			start: String(new Date().getFullYear()),
			end: null,
			hidden: true,
		},
	];
}

export function finalizeResumeData(
	payload: ResumeDataSource,
	skillsCategoryMapPayload: SkillsCategoryMap[],
	masterdata: ResumeMasterData,
): ResumeData {
	const { manual: manualSkills, flat: flatSkills } = partitionResumeSkillsInput(payload.skills);
	const normalizedWork = normalizeWorkSummaryFields(payload.work.filter((item) => !item.hidden));
	const projectsWithManualSkills = appendSyntheticManualSkillsProject(payload.sideProjects, flatSkills);
	const aggregation = buildSkillStats(normalizedWork, projectsWithManualSkills);
	const scoreBySkill = scoreMapForTrackedSkills(aggregation.skillStats, aggregation.nowYear);

	return {
		...payload,
		education: payload.education.filter((item) => !item.hidden),
		work: normalizedWork,
		sideProjects: projectsWithManualSkills,
		skills: [
			...manualSkills,
			...buildSkillsFromExperiencesAndProjects(aggregation, scoreBySkill, skillsCategoryMapPayload, masterdata),
		],
		masterdata,
	};
}
