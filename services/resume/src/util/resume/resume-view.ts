import { pathnameFor } from '@/util/locale/locales';
import type { ResumeData, ResumeView } from '@/util/types';
import { isObject } from './resume-skills-validate';

const VIEW_KEYS = new Set(['label', 'about', 'summary', 'workOrder', 'hide', 'skillSectionsFirst']);

function requireText(record: Record<string, unknown>, key: string): string {
	const value = record[key];
	if (typeof value !== 'string' || value.trim().length === 0) {
		throw new Error(`View ${key} must be a non-empty string`);
	}
	return value;
}

function optionalRefs(record: Record<string, unknown>, key: string, known: ReadonlySet<string>): string[] | undefined {
	const value = record[key];
	if (value === undefined) {
		return undefined;
	}
	if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
		throw new Error(`View ${key} must be a string array`);
	}
	const unknown = value.find((item) => !known.has(item));
	if (unknown !== undefined) {
		throw new Error(`View ${key} references "${unknown}", which is not in the resume`);
	}
	return value;
}

export function assertResumeViewPayload(raw: unknown, master: ResumeData): ResumeView {
	if (!isObject(raw)) {
		throw new Error('View is not an object');
	}
	const extra = Object.keys(raw).find((key) => !VIEW_KEYS.has(key));
	if (extra !== undefined) {
		throw new Error(`View has an unknown key "${extra}": a view may only reword the headline and reorder or hide`);
	}

	const workIds = new Set(master.work.map((item) => item.id));
	const entryIds = new Set([...workIds, ...master.sideProjects.map((item) => item.id)]);
	const sections = new Set(master.skills.map((section) => section.section));

	return {
		label: requireText(raw, 'label'),
		about: requireText(raw, 'about'),
		summary: requireText(raw, 'summary'),
		workOrder: optionalRefs(raw, 'workOrder', workIds),
		hide: optionalRefs(raw, 'hide', entryIds),
		skillSectionsFirst: optionalRefs(raw, 'skillSectionsFirst', sections),
	};
}

function rankBy(order: readonly string[] = []): (key: string) => number {
	return (key) => {
		const index = order.indexOf(key);
		return index === -1 ? order.length : index;
	};
}

function viewWebsiteUrl(masterUrl: string, locale: string, view: string): string {
	if (!masterUrl) {
		return masterUrl;
	}
	try {
		return `${new URL(masterUrl).origin}${pathnameFor(locale, view)}`;
	} catch {
		return masterUrl;
	}
}

export interface ApplyResumeViewOptions {
	readonly locale: string;
	readonly id: string;
}

export function applyResumeView(master: ResumeData, view: ResumeView, options: ApplyResumeViewOptions): ResumeData {
	const hidden = new Set(view.hide);
	const workRank = rankBy(view.workOrder);
	const sectionRank = rankBy(view.skillSectionsFirst);

	return {
		...master,
		about: view.about,
		summary: view.summary,
		personalWebsiteUrl: viewWebsiteUrl(master.personalWebsiteUrl, options.locale, options.id),
		work: master.work.filter((item) => !hidden.has(item.id)).toSorted((a, b) => workRank(a.id) - workRank(b.id)),
		sideProjects: master.sideProjects.filter((item) => !hidden.has(item.id)),
		skills: master.skills.toSorted((a, b) => sectionRank(a.section) - sectionRank(b.section)),
		view: { id: options.id, label: view.label },
	};
}
