import { describe, expect, it } from 'vitest';
import { finalizeResumeData, mergeMasterdata, type ResumeDataSource } from '@/util/resume/resume-data-skills';
import type { SkillsCategoryMap } from '@/util/types';

const emptyCategoryMap: SkillsCategoryMap[] = [];

describe('mergeMasterdata', () => {
	it('returns built-in defaults for non-object payloads', () => {
		expect(mergeMasterdata(null).default.locale).toBe('en');
		expect(mergeMasterdata('x').default.theme).toBe('system');
	});

	it('fills missing default and options from defaults', () => {
		const m = mergeMasterdata({});
		expect(m.default.locale).toBe('en');
		expect(m.options.skills.minScore).toBe(0);
	});

	it('merges partial default and options.skills', () => {
		const m = mergeMasterdata({
			default: { locale: 'fr', theme: 'dark', showSkillsDetails: true },
			options: { skills: { minScore: 5, maxItemsPerCategory: 3 } },
		});
		expect(m.default.locale).toBe('fr');
		expect(m.options.skills.minScore).toBe(5);
		expect(m.options.skills.maxItemsPerCategory).toBe(3);
	});
});

describe('finalizeResumeData', () => {
	it('maps work.description to summary when summary is absent', () => {
		const masterdata = mergeMasterdata({});
		const payload = {
			name: 'N',
			about: 'A',
			summary: 'Tag',
			avatarUrl: '',
			personalWebsiteUrl: '',
			location: '',
			locationLink: '',
			initials: 'N',
			contact: { email: 'e', tel: 't', social: [] },
			education: [],
			sideProjects: [],
			work: [
				{
					company: 'Co',
					url: 'https://co.test',
					badges: [],
					title: 'T',
					start: '2020',
					end: null,
					achievements: [],
					description: 'From description field',
				},
			],
			skills: [],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, emptyCategoryMap, masterdata);
		expect(data.work[0].summary).toBe('From description field');
	});

	it('uses flat skills string list for synthetic project', () => {
		const masterdata = mergeMasterdata({});
		const payload = {
			name: 'N',
			about: 'A',
			summary: 'S',
			avatarUrl: '',
			personalWebsiteUrl: '',
			location: '',
			locationLink: '',
			initials: 'N',
			contact: { email: 'e', tel: 't', social: [] },
			education: [],
			sideProjects: [],
			work: [],
			skills: ['Elixir', 'Rust'],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, emptyCategoryMap, masterdata);
		const synthetic = data.sideProjects.find((p) => p.title === 'Manual Skills');
		expect(synthetic?.skills).toEqual(['Elixir', 'Rust']);
	});
});
