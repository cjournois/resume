import { beforeEach, describe, expect, it, vi } from 'bun:test';
import { getMasterdataDefaultLocale, loadResumeDataForLocale, resetResumeDataLoadCaches } from '@/util/resume';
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
			id: 'company',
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
	sideProjects: [{ id: 'portfolio', title: 'Portfolio', skills: ['React'], description: 'A website', start: '2024' }],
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

function okJson(data: unknown): Response {
	return { ok: true, json: vi.fn().mockResolvedValue(data) } as unknown as Response;
}

function mockFetchChain(overrides: { resume?: unknown; masterdata?: unknown; skills?: unknown; ui?: unknown } = {}) {
	return vi
		.spyOn(globalThis, 'fetch')
		.mockResolvedValueOnce(okJson(overrides.resume ?? mockRawResumeData))
		.mockResolvedValueOnce(okJson(overrides.masterdata ?? mockMasterdata))
		.mockResolvedValueOnce(okJson(overrides.skills ?? mockSkillsCategoryMap))
		.mockResolvedValueOnce(okJson(overrides.ui ?? mockResumeUi));
}

function mockFetchRouter(routes: Record<string, Response | (() => Response)>) {
	return vi.spyOn(globalThis, 'fetch').mockImplementation(((input: RequestInfo | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		for (const [pattern, resp] of Object.entries(routes)) {
			if (url.includes(pattern)) {
				return Promise.resolve(typeof resp === 'function' ? resp() : resp);
			}
		}
		return Promise.resolve({ ok: false } as Response);
	}) as typeof globalThis.fetch);
}

const mergedSkillsExpectation = [
	{ section: 'Languages', items: [{ name: 'TypeScript' }] },
	{ section: 'Frontend', items: [{ name: 'React' }] },
];

function expectLoadedResumeMatchesMergedFixture(data: ResumeData) {
	expect(data).toMatchObject({ ...mockResumeData, skills: mergedSkillsExpectation });
}

describe('loadResumeDataForLocale', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		resetResumeDataLoadCaches();
	});

	it('should reuse cached fetches when loading the same locale twice', async () => {
		const fetchSpy = mockFetchChain();
		const first = await loadResumeDataForLocale('en');
		const second = await loadResumeDataForLocale('en');

		expectLoadedResumeMatchesMergedFixture(first);
		expectLoadedResumeMatchesMergedFixture(second);
		for (const section of first.skills) {
			for (const item of section.items) {
				expect(item.stats).toBeDefined();
				expect(item.stats?.count).toBeGreaterThan(0);
			}
		}
		expect(fetchSpy).toHaveBeenCalledTimes(4);
	});

	it('should throw when the resume JSON response is not ok', async () => {
		mockFetchRouter({
			masterdata: okJson(mockMasterdata),
			'/ui.json': okJson(mockResumeUi),
			'skills-categories': okJson(mockSkillsCategoryMap),
		});

		let thrown: unknown;
		try {
			await loadResumeDataForLocale('en');
		} catch (e) {
			thrown = e;
		}
		expect(thrown).toBeInstanceOf(Error);
		expect((thrown as Error).message).toBe('Failed to load resume data from /data/en/resume.json');
	});

	it('should clear the cache after a failed load and refetch on the next call', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch');
		[{ invalid: true }, mockMasterdata, mockSkillsCategoryMap, mockResumeUi].forEach((d) =>
			fetchSpy.mockResolvedValueOnce(okJson(d)),
		);

		let thrown: unknown;
		try {
			await loadResumeDataForLocale('en');
		} catch (e) {
			thrown = e;
		}
		expect(thrown).toBeDefined();

		[mockRawResumeData, mockMasterdata, mockSkillsCategoryMap, mockResumeUi].forEach((d) =>
			fetchSpy.mockResolvedValueOnce(okJson(d)),
		);
		const recovered = await loadResumeDataForLocale('en');
		expectLoadedResumeMatchesMergedFixture(recovered);
		expect(fetchSpy).toHaveBeenCalledTimes(8);
	});

	it('should order skills by inferred score from recency and mention frequency', async () => {
		const fetchSpy = mockFetchChain({
			resume: {
				...mockRawResumeData,
				work: [
					{ ...mockRawResumeData.work[0], start: '2018', end: '2019', skills: ['TypeScript'] },
					{ ...mockRawResumeData.work[0], id: 'later', start: '2025', end: null, skills: ['React', 'React'] },
				],
				sideProjects: [
					{ id: 'portfolio', title: 'Portfolio', skills: ['React'], description: 'A website', start: '2026' },
				],
			},
			skills: [{ section: 'Frontend', skills: ['TypeScript', 'React'] }],
		});

		const data = await loadResumeDataForLocale('en');
		expect(data.skills[0].section).toBe('Frontend');
		expect(data.skills[0].items.map((item) => item.name)).toEqual(['React', 'TypeScript']);
		expect(data.skills[0].items[0].stats?.count).toBeGreaterThan(data.skills[0].items[1].stats?.count ?? 0);
		expect(data.skills[0].items[0].stats?.score).toBeGreaterThan(data.skills[0].items[1].stats?.score ?? 0);
		expect(fetchSpy).toHaveBeenCalledTimes(4);
	});

	it('should omit stray skills instead of creating an Other section', async () => {
		mockFetchChain({
			resume: { ...mockRawResumeData, work: [{ ...mockRawResumeData.work[0], skills: ['TypeScript', 'Elixir'] }] },
			skills: [{ section: 'Languages', skills: ['TypeScript'] }],
		});
		const data = await loadResumeDataForLocale('en');
		expect(data.skills).toHaveLength(1);
		expect(data.skills[0].section).toBe('Languages');
		expect(data.skills[0].items.map((item) => item.name)).toEqual(['TypeScript']);
	});

	it('should copy work description into summary when summary is absent', async () => {
		mockFetchChain({
			resume: {
				...mockRawResumeData,
				work: [{ ...mockRawResumeData.work[0], summary: undefined, description: 'Description fallback text' }],
			},
		});
		const data = await loadResumeDataForLocale('en');
		expect(data.work[0].summary).toBe('Description fallback text');
	});

	it('should expand a flat skills array into categorized sections', async () => {
		mockFetchChain({ resume: { ...mockRawResumeData, skills: ['TypeScript'] } });
		const data = await loadResumeDataForLocale('en');
		expect(data.skills[0].section).toBe('Languages');
		expect(data.skills[0].items[0].name).toBe('TypeScript');
	});

	it('should drop skills sections that fail masterdata score and count filters', async () => {
		mockFetchChain({
			resume: {
				...mockRawResumeData,
				work: [{ ...mockRawResumeData.work[0], start: '2012', end: '2012', skills: ['TypeScript', 'React'] }],
				sideProjects: [],
			},
			masterdata: {
				options: { skills: { minScore: 25, maxItemsPerCategory: 1 } },
				default: { locale: 'en', theme: 'system', showSkillsDetails: true },
			},
			skills: [{ section: 'Frontend', skills: ['TypeScript', 'React'] }],
		});
		const data = await loadResumeDataForLocale('en');
		expect(data.skills).toHaveLength(0);
		expect(data.masterdata?.default.showSkillsDetails).toBe(true);
	});

	it('should fall back to English skills categories and UI when the locale files are missing', async () => {
		const fetchSpy = mockFetchRouter({
			'/data/ko/resume.json': okJson(mockRawResumeData),
			'/data/ko/skills-categories.json': { ok: false } as Response,
			'/data/en/skills-categories.json': okJson(mockSkillsCategoryMap),
			'masterdata.json': okJson(mockMasterdata),
			'/data/ko/ui.json': { ok: false } as Response,
			'/data/en/ui.json': okJson(mockResumeUi),
		});

		const data = await loadResumeDataForLocale('ko');
		expect(data.name).toBe('Jane Doe');
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/ko/skills-categories.json'));
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/en/skills-categories.json'));
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/ko/ui.json'));
		expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/data/en/ui.json'));
	});

	it('should fetch masterdata only once when default locale is requested before a full load', async () => {
		const fetchSpy = mockFetchRouter({
			'/data/en/resume.json': okJson(mockRawResumeData),
			'/data/en/skills-categories.json': okJson(mockSkillsCategoryMap),
			'masterdata.json': okJson(mockMasterdata),
			'/data/en/ui.json': okJson(mockResumeUi),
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

	it.each([
		['null when masterdata is not ok', { ok: false } as Response, null],
		['the nested default locale', okJson({ default: { locale: 'fr' } }), 'fr'],
		['null when masterdata has no usable default locale', okJson({ default: { locale: '' } }), null],
		['null when masterdata is not an object', okJson(null), null],
		['null when masterdata default is not an object', okJson({ default: 'fr' }), null],
		['null when masterdata default locale is not a string', okJson({ default: { locale: 7 } }), null],
	])('should return %s from getMasterdataDefaultLocale', async (_label, response, expected) => {
		resetResumeDataLoadCaches();
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
		expect(await getMasterdataDefaultLocale()).toBe(expected);
	});

	it.each([
		['masterdata', 'masterdata.json', /Failed to load masterdata/],
		['skills category map', 'skills-categories', /Failed to load skills category map/],
		['UI strings', '/data/en/ui.json', /Failed to load UI strings/],
	])('should throw when %s cannot be loaded', async (_label, failPattern, expectedError) => {
		resetResumeDataLoadCaches();
		const routes: Record<string, Response> = {
			'/data/en/resume.json': okJson(mockRawResumeData),
			'masterdata.json': okJson(mockMasterdata),
			'skills-categories': okJson(mockSkillsCategoryMap),
			'/data/en/ui.json': okJson(mockResumeUi),
		};
		for (const key of Object.keys(routes)) {
			if (key.includes(failPattern)) {
				routes[key] = { ok: false } as Response;
			}
		}
		mockFetchRouter(routes);

		let thrown: unknown;
		try {
			await loadResumeDataForLocale('en');
		} catch (e) {
			thrown = e;
		}
		expect(thrown).toBeInstanceOf(Error);
		expect((thrown as Error).message).toMatch(expectedError);
	});

	it.each([
		[
			'skills category map',
			'ko',
			'skills-categories',
			'Failed to load skills category map from /data/ko/skills-categories.json or /data/en/skills-categories.json',
		],
		[
			'skills category map',
			'en',
			'skills-categories',
			'Failed to load skills category map from /data/en/skills-categories.json',
		],
		['UI strings', 'ko', 'ui.json', 'Failed to load UI strings from /data/ko/ui.json or /data/en/ui.json'],
		['UI strings', 'en', 'ui.json', 'Failed to load UI strings from /data/en/ui.json'],
	])('should name every tried URL when %s for %s cannot be loaded', async (_label, locale, failPattern, message) => {
		const routes: Record<string, Response> = {
			[`/data/${locale}/resume.json`]: okJson(mockRawResumeData),
			'masterdata.json': okJson(mockMasterdata),
			'skills-categories': okJson(mockSkillsCategoryMap),
			'ui.json': okJson(mockResumeUi),
		};
		routes[failPattern] = { ok: false } as Response;
		mockFetchRouter(routes);

		await expect(loadResumeDataForLocale(locale)).rejects.toThrow(message);
	});

	describe('with a view', () => {
		const architectView = { label: 'Architect', about: 'Architect', summary: 'Designs systems.' };

		function serveWithView(viewResponse: Response) {
			return mockFetchRouter({
				'/data/en/resume.json': okJson(mockRawResumeData),
				'masterdata.json': okJson(mockMasterdata),
				'skills-categories': okJson(mockSkillsCategoryMap),
				'/data/en/ui.json': okJson(mockResumeUi),
				'/data/en/views/architect.json': viewResponse,
			});
		}

		it('should apply the view on top of the master and cache it apart from the master', async () => {
			const fetchSpy = serveWithView(okJson(architectView));

			const master = await loadResumeDataForLocale('en');
			const first = await loadResumeDataForLocale('en', 'architect');
			const second = await loadResumeDataForLocale('en', 'architect');

			expect(master.about).toBe('Engineer');
			expect(first.about).toBe('Architect');
			expect(first.view).toEqual({ id: 'architect', label: 'Architect' });
			expect(second).toBe(first);
			expect(fetchSpy).toHaveBeenCalledTimes(5);
		});

		it.each([['astronaut'], [null], ['']])('should serve the master for the view %p', async (view) => {
			const fetchSpy = serveWithView(okJson(architectView));

			const data = await loadResumeDataForLocale('en', view);

			expect(data.view).toBeUndefined();
			expect(fetchSpy).toHaveBeenCalledTimes(4);
		});

		it('should fail when the view file cannot be loaded', async () => {
			serveWithView({ ok: false } as Response);

			await expect(loadResumeDataForLocale('en', 'architect')).rejects.toThrow(
				'Failed to load the resume view from /data/en/views/architect.json',
			);
		});

		it('should fail when the view references an entry the master lacks', async () => {
			serveWithView(okJson({ ...architectView, hide: ['ghost'] }));

			await expect(loadResumeDataForLocale('en', 'architect')).rejects.toThrow('View hide references "ghost"');
		});
	});

	it('should reject an invalid skills category map from the fallback locale', async () => {
		mockFetchRouter({
			'/data/ko/resume.json': okJson(mockRawResumeData),
			'masterdata.json': okJson(mockMasterdata),
			'/data/en/skills-categories.json': okJson({}),
			'ui.json': okJson(mockResumeUi),
		});

		await expect(loadResumeDataForLocale('ko')).rejects.toThrow('Skills category map is not an array');
	});
});
