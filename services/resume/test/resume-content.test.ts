import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getResumeLocales, getResumeViews } from '@/util/locale/locales';
import { loadResumeDataForLocale, resetResumeDataLoadCaches } from '@/util/resume';
import type { ResumeData } from '@/util/types';

const publicDir = path.join(import.meta.dirname, '../public');

function readResume(locale: string): ResumeData {
	return JSON.parse(readFileSync(path.join(publicDir, 'data', locale, 'resume.json'), 'utf8'));
}

beforeEach(() => {
	resetResumeDataLoadCaches();
	vi.spyOn(globalThis, 'fetch').mockImplementation(((input: RequestInfo | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
		return Promise.resolve(Response.json(JSON.parse(readFileSync(path.join(publicDir, url), 'utf8'))));
	}) as typeof globalThis.fetch);
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('published resume content', () => {
	it('should give the same entries the same ids in every locale', () => {
		const [first, ...others] = getResumeLocales().map(readResume);

		for (const other of others) {
			expect(other.work.map(({ id }) => id)).toEqual(first.work.map(({ id }) => id));
			expect(other.sideProjects.map(({ id }) => id)).toEqual(first.sideProjects.map(({ id }) => id));
		}
	});

	it('should carry the same LinkedIn data in every locale', () => {
		const [first, ...others] = getResumeLocales().map((locale) => {
			const { work, education, linkedin } = readResume(locale);
			return {
				work: work.map((entry) => entry.linkedin),
				education: education.map((entry) => entry.linkedin),
				linkedin,
			};
		});

		expect(first.linkedin?.topSkills).toEqual(first.linkedin?.skills.slice(0, 5));
		for (const other of others) {
			expect(other).toEqual(first);
		}
	});

	it('should link side projects away from the site itself', () => {
		for (const locale of getResumeLocales()) {
			const { personalWebsiteUrl, sideProjects } = readResume(locale);
			const siteHost = new URL(personalWebsiteUrl).hostname;

			for (const { url } of sideProjects) {
				if (url) {
					expect(new URL(url).hostname).not.toBe(siteHost);
				}
			}
		}
	});

	it('should translate every badge outside English, licence names aside', () => {
		const english = readResume('en');
		const licence = /^GNU [A-Z]+-\d/;

		for (const locale of getResumeLocales().filter((code) => code !== 'en')) {
			const resume = readResume(locale);

			for (const section of ['work', 'sideProjects'] as const) {
				resume[section].forEach(({ id, badges }, index) => {
					const englishBadges = english[section][index]?.badges ?? [];
					const shared = (badges ?? []).filter((badge) => englishBadges.includes(badge) && !licence.test(badge));
					expect({ locale, id, shared }).toEqual({ locale, id, shared: [] });
				});
			}
		}
	});

	it('should offer the same views in every locale', () => {
		const [first, ...others] = getResumeLocales().map((locale) => getResumeViews(locale).map(({ id }) => id));

		expect(first).toEqual(['ai-architect', 'architect', 'dsi']);
		for (const other of others) {
			expect(other).toEqual(first);
		}
	});

	it.each(getResumeLocales().flatMap((locale) => getResumeViews(locale).map(({ id }) => [locale, id] as const)))(
		'should load the %s %s view against its master without adding a fact',
		async (locale, view) => {
			const master = await loadResumeDataForLocale(locale);

			const data = await loadResumeDataForLocale(locale, view);

			expect(data.view?.id).toBe(view);
			expect(data.education).toEqual(master.education);
			expect(data.skills.toSorted((a, b) => a.section.localeCompare(b.section))).toEqual(
				master.skills.toSorted((a, b) => a.section.localeCompare(b.section)),
			);
			for (const item of data.work) {
				expect(master.work).toContainEqual(item);
			}
		},
	);
});
