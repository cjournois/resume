import { describe, expect, it } from 'bun:test';
import { finalizeResumeData, mergeMasterdata, type ResumeDataSource } from '@/util/resume/resume-data-skills';
import type { SkillsCategoryMap } from '@/util/types';

const emptyCategoryMap: SkillsCategoryMap[] = [];

describe('mergeMasterdata', () => {
	it('should apply built-in masterdata defaults for non-object payloads', () => {
		expect(mergeMasterdata(null).default.locale).toBe('en');
		expect(mergeMasterdata('x').default.theme).toBe('system');
	});

	it('should fill missing default and skills options from defaults', () => {
		const m = mergeMasterdata({});
		expect(m.default.locale).toBe('en');
		expect(m.options.skills.minScore).toBe(0);
	});

	it('should preserve partial default and skills overrides', () => {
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
	it('should copy work.description into summary during finalize when summary is absent', () => {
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
					id: 'co',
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

	it('should keep hidden work and education entries in the data but off the rendered resume', () => {
		const masterdata = mergeMasterdata({});
		const job = (id: string, hidden?: boolean) => ({
			id,
			company: id,
			url: '',
			badges: [],
			title: 'T',
			start: '2016',
			end: '2016',
			achievements: [],
			description: 'D',
			skills: ['Docker'],
			hidden,
		});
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
			education: [
				{ school: 'CESI', degree: 'Master', start: '2019', end: '2022' },
				{ school: 'Lycée', degree: 'Bac', start: '2011', end: '2015', hidden: true },
			],
			sideProjects: [],
			work: [job('shown'), job('summer-job', true)],
			skills: [],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, emptyCategoryMap, masterdata);

		expect(data.work.map((w) => w.id)).toEqual(['shown']);
		expect(data.education.map((e) => e.school)).toEqual(['CESI']);
	});

	it('should materialize flat manual skills as a synthetic side project', () => {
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

	it('should default work summary to empty when neither summary nor description exists', () => {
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
					id: 'co',
					company: 'Co',
					url: 'https://co.test',
					badges: [],
					title: 'T',
					start: 'ongoing',
					end: null,
					achievements: [],
					skills: [],
				},
			],
			skills: [],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, emptyCategoryMap, masterdata);
		expect(data.work[0].summary).toBe('');
	});

	it('should break ties between same-score skills with localeCompare order', () => {
		const masterdata = mergeMasterdata({});
		const categoryMap: SkillsCategoryMap[] = [{ section: 'Stack', skills: ['beta', 'alpha'] }];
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
			work: [
				{
					id: 'a',
					company: 'A',
					url: 'https://a.test',
					badges: [],
					title: 'Dev',
					start: '2020',
					end: null,
					summary: '',
					achievements: [],
					skills: ['alpha'],
				},
				{
					id: 'b',
					company: 'B',
					url: 'https://b.test',
					badges: [],
					title: 'Dev',
					start: '2020',
					end: null,
					summary: '',
					achievements: [],
					skills: ['beta'],
				},
			],
			skills: [],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, categoryMap, masterdata);
		const stack = data.skills.find((s) => s.section === 'Stack');
		expect(stack?.items.map((i) => i.name)).toEqual(['alpha', 'beta']);
	});

	it('should keep structured manual skill sections alongside generated categories', () => {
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
			skills: [{ section: 'Manual', items: [{ name: 'Go' }] }],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, emptyCategoryMap, masterdata);
		const manual = data.skills.find((s) => s.section === 'Manual');
		expect(manual?.items.map((i) => i.name)).toEqual(['Go']);
	});

	it('should add diversity weight when a skill appears in both work and projects', () => {
		const masterdata = mergeMasterdata({});
		const categoryMap: SkillsCategoryMap[] = [{ section: 'Shared', skills: ['Rust'] }];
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
			sideProjects: [
				{
					title: 'P',
					skills: ['Rust'],
					description: '',
					start: '2024',
					end: null,
				},
			],
			work: [
				{
					id: 'co',
					company: 'Co',
					url: 'https://co.test',
					badges: [],
					title: 'Dev',
					start: '2024',
					end: null,
					summary: '',
					achievements: [],
					skills: ['Rust'],
				},
			],
			skills: [],
		} as unknown as ResumeDataSource;

		const data = finalizeResumeData(payload, categoryMap, masterdata);
		const rust = data.skills.find((s) => s.section === 'Shared')?.items[0];
		expect(rust?.name).toBe('Rust');
		expect(rust?.stats?.score).toBeGreaterThan(0);
	});
});
