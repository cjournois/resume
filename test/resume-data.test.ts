import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	getMasterdataDefaultLocale,
	loadResumeDataForLocale,
	resetResumeDataLoadCaches,
} from '@/util/resume';
import type { ResumeData } from '@/util/types';
import { mockResumeUi } from './mock-resume-ui';

const mockResumeData: ResumeData = {
	name: 'Jane Doe',
	initials: 'JD',
	location: 'Paris',
	locationLink: 'https://maps.example/paris',
	about: 'Engineer',
	summary: 'Platform engineer with product focus.',
	avatarUrl: 'https://example.com/avatar.png',
	personalWebsiteUrl: 'https://example.com',
	contact: {
		email: 'jane@example.com',
		tel: '+33000000000',
		social: [{ name: 'GitHub', url: 'https://github.com/jane', icon: 'github' }],
	},
	education: [{ school: 'School', degree: 'CS', start: '2015', end: '2020' }],
	work: [
		{
			company: 'Company',
			url: 'https://company.example',
			badges: [],
			title: 'Engineer',
			start: '2021',
			end: '2024',
			summary: 'Built systems',
			achievements: ['A'],
			skills: ['TypeScript'],
		},
	],
	skills: [
		{ section: 'Languages', items: [{ name: 'TypeScript' }] },
		{ section: 'Frontend', items: [{ name: 'React' }] },
	],
	sideProjects: [{ title: 'Portfolio', skills: ['React'], description: 'A website', start: '2024' }],
	ui: mockResumeUi,
};

const mockRawResumeData = {
	...mockResumeData,
	skills: undefined,
};

const mockSkillsCategoryMap = [
	{ section: 'Languages', skills: ['TypeScript'] },
	{ section: 'Frontend', skills: ['React'] },
];

const mockMasterdata = {
	default: {
		locale: 'en',
		theme: 'system' as const,
		showSkillsDetails: false,
	},
	options: {
		skills: {
			minScore: 0,
			maxItemsPerCategory: 999,
		},
	},
};

function mockUiFetchResponse() {
	return {
		ok: true,
		json: vi.fn().mockResolvedValue(mockResumeUi),
	} as unknown as Response;
}

describe('loadResumeDataForLocale', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		resetResumeDataLoadCaches();
	});

	it('caches successful responses for the same locale', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockRawResumeData),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockMasterdata),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
			} as unknown as Response)
			.mockResolvedValueOnce(mockUiFetchResponse());

		const first = await loadResumeDataForLocale('en');
		const second = await loadResumeDataForLocale('en');

		expect(first).toMatchObject({
			...mockResumeData,
			skills: [
				{ section: 'Languages', items: [{ name: 'TypeScript' }] },
				{ section: 'Frontend', items: [{ name: 'React' }] },
			],
		});
		expect(second).toMatchObject({
			...mockResumeData,
			skills: [
				{ section: 'Languages', items: [{ name: 'TypeScript' }] },
				{ section: 'Frontend', items: [{ name: 'React' }] },
			],
		});
		for (const section of first.skills) {
			for (const item of section.items) {
				expect(item.stats).toBeDefined();
				expect(item.stats?.count).toBeGreaterThan(0);
			}
		}
		expect(fetchSpy).toHaveBeenCalledTimes(4);
	});

	it('throws when resume response is not ok', async () => {
		vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			if (url.includes('/data/en/resume.json')) {
				return Promise.resolve({ ok: false } as Response);
			}
			if (url.includes('masterdata')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockMasterdata),
				} as unknown as Response);
			}
			if (url.includes('/ui.json')) {
				return Promise.resolve(mockUiFetchResponse());
			}
			return Promise.resolve({
				ok: true,
				json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
			} as unknown as Response);
		});

		await expect(loadResumeDataForLocale('en')).rejects.toThrow(
			'Failed to load resume data from /data/en/resume.json',
		);
	});

	it('clears cache after failure and retries fetch on next call', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch');

		fetchSpy.mockResolvedValueOnce({
			ok: true,
			json: vi.fn().mockResolvedValue({ invalid: true }),
		} as unknown as Response);
		fetchSpy.mockResolvedValueOnce({
			ok: true,
			json: vi.fn().mockResolvedValue(mockMasterdata),
		} as unknown as Response);
		fetchSpy.mockResolvedValueOnce({
			ok: true,
			json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
		} as unknown as Response);
		fetchSpy.mockResolvedValueOnce(mockUiFetchResponse());

		await expect(loadResumeDataForLocale('en')).rejects.toThrow();

		fetchSpy.mockResolvedValueOnce({
			ok: true,
			json: vi.fn().mockResolvedValue(mockRawResumeData),
		} as unknown as Response);
		fetchSpy.mockResolvedValueOnce({
			ok: true,
			json: vi.fn().mockResolvedValue(mockMasterdata),
		} as unknown as Response);
		fetchSpy.mockResolvedValueOnce({
			ok: true,
			json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
		} as unknown as Response);
		fetchSpy.mockResolvedValueOnce(mockUiFetchResponse());

		await expect(loadResumeDataForLocale('en')).resolves.toMatchObject({
			...mockResumeData,
			skills: [
				{ section: 'Languages', items: [{ name: 'TypeScript' }] },
				{ section: 'Frontend', items: [{ name: 'React' }] },
			],
		});
		expect(fetchSpy).toHaveBeenCalledTimes(8);
	});

	it('sorts skills by hidden score based on recency and frequency', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue({
					...mockRawResumeData,
					work: [
						{
							...mockRawResumeData.work[0],
							start: '2018',
							end: '2019',
							skills: ['TypeScript'],
						},
						{
							...mockRawResumeData.work[0],
							start: '2025',
							end: null,
							skills: ['React', 'React'],
						},
					],
					sideProjects: [{ title: 'Portfolio', skills: ['React'], description: 'A website', start: '2026' }],
				}),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockMasterdata),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue([
					{ section: 'Frontend', skills: ['TypeScript', 'React'] },
				]),
			} as unknown as Response)
			.mockResolvedValueOnce(mockUiFetchResponse());

		const data = await loadResumeDataForLocale('en');
		expect(data.skills[0].section).toBe('Frontend');
		expect(data.skills[0].items.map((item) => item.name)).toEqual(['React', 'TypeScript']);
		expect(data.skills[0].items[0].stats?.count).toBeGreaterThan(data.skills[0].items[1].stats?.count ?? 0);
		expect(data.skills[0].items[0].stats?.score).toBeGreaterThan(data.skills[0].items[1].stats?.score ?? 0);
		expect(fetchSpy).toHaveBeenCalledTimes(4);
	});

	it('does not create an Other section for uncategorized skills', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue({
					...mockRawResumeData,
					work: [
						{
							...mockRawResumeData.work[0],
							skills: ['TypeScript', 'Elixir'],
						},
					],
				}),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockMasterdata),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue([
					{ section: 'Languages', skills: ['TypeScript'] },
				]),
			} as unknown as Response)
			.mockResolvedValueOnce(mockUiFetchResponse());

		const data = await loadResumeDataForLocale('en');
		expect(data.skills).toHaveLength(1);
		expect(data.skills[0].section).toBe('Languages');
		expect(data.skills[0].items.map((item) => item.name)).toEqual(['TypeScript']);
	});

	it('maps work description to summary when summary is missing', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue({
					...mockRawResumeData,
					work: [
						{
							...mockRawResumeData.work[0],
							summary: undefined,
							description: 'Description fallback text',
						},
					],
				}),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockMasterdata),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
			} as unknown as Response)
			.mockResolvedValueOnce(mockUiFetchResponse());

		const data = await loadResumeDataForLocale('en');
		expect(data.work[0].summary).toBe('Description fallback text');
	});

	it('parses flat manual skills through the generated skills pipeline', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue({
					...mockRawResumeData,
					skills: ['TypeScript'],
				}),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockMasterdata),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
			} as unknown as Response)
			.mockResolvedValueOnce(mockUiFetchResponse());

		const data = await loadResumeDataForLocale('en');
		expect(data.skills[0].section).toBe('Languages');
		expect(data.skills[0].items[0].name).toBe('TypeScript');
	});

	it('applies masterdata filtering to skills sections', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue({
					...mockRawResumeData,
					work: [
						{
							...mockRawResumeData.work[0],
							start: '2012',
							end: '2012',
							skills: ['TypeScript', 'React'],
						},
					],
					sideProjects: [],
				}),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue({
					options: {
						skills: {
							minScore: 25,
							maxItemsPerCategory: 1,
						},
					},
					default: {
						locale: 'en',
						theme: 'system',
						showSkillsDetails: true,
					},
				}),
			} as unknown as Response)
			.mockResolvedValueOnce({
				ok: true,
				json: vi.fn().mockResolvedValue([
					{ section: 'Frontend', skills: ['TypeScript', 'React'] },
				]),
			} as unknown as Response)
			.mockResolvedValueOnce(mockUiFetchResponse());

		const data = await loadResumeDataForLocale('en');
		expect(data.skills).toHaveLength(0);
		expect(data.masterdata?.default.showSkillsDetails).toBe(true);
	});

	it('loadResumeDataForLocale falls back to English skills categories when locale file is missing', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			if (url.includes('/data/ko/resume.json')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockRawResumeData),
				} as unknown as Response);
			}
			if (url.includes('/data/ko/skills-categories.json')) {
				return Promise.resolve({ ok: false } as Response);
			}
			if (url.includes('/data/en/skills-categories.json')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
				} as unknown as Response);
			}
			if (url.includes('masterdata.json')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockMasterdata),
				} as unknown as Response);
			}
			if (url.includes('/data/ko/ui.json')) {
				return Promise.resolve({ ok: false } as Response);
			}
			if (url.includes('/data/en/ui.json')) {
				return Promise.resolve(mockUiFetchResponse());
			}
			return Promise.resolve({ ok: false } as Response);
		});

		const data = await loadResumeDataForLocale('ko');
		expect(data.name).toBe('Jane Doe');
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/ko/skills-categories.json'));
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/en/skills-categories.json'));
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/ko/ui.json'));
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/en/ui.json'));
	});

	it('fetches masterdata.json once when getMasterdataDefaultLocale precedes loadResumeDataForLocale', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			if (url.includes('/data/en/resume.json')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockRawResumeData),
				} as unknown as Response);
			}
			if (url.includes('/data/en/skills-categories.json')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockSkillsCategoryMap),
				} as unknown as Response);
			}
			if (url.includes('masterdata.json')) {
				return Promise.resolve({
					ok: true,
					json: vi.fn().mockResolvedValue(mockMasterdata),
				} as unknown as Response);
			}
			if (url.includes('/data/en/ui.json')) {
				return Promise.resolve(mockUiFetchResponse());
			}
			return Promise.resolve({ ok: false } as Response);
		});

		await getMasterdataDefaultLocale();
		await loadResumeDataForLocale('en');

		const masterdataCalls = fetchSpy.mock.calls.filter((call) => {
			const input = call[0] as RequestInfo | URL;
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			return url.includes('masterdata.json');
		});
		expect(masterdataCalls).toHaveLength(1);
	});
});
