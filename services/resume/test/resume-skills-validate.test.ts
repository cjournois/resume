import { describe, expect, it } from 'bun:test';
import {
	assertManualSkillsShape,
	assertMasterdataShape,
	assertResumeDataShape,
	assertSkillsCategoryMapShape,
} from '@/util/resume/resume-skills-validate';
import type { ResumeMasterData } from '@/util/types';

const validMasterdata: ResumeMasterData = {
	default: { locale: 'en', theme: 'system', showSkillsDetails: false },
	options: { skills: { minScore: 0, maxItemsPerCategory: 10 } },
};

describe('resume-skills-validate', () => {
	it('should have assertResumeDataShape reject non-objects', () => {
		expect(() => {
			assertResumeDataShape(null);
		}).toThrow('Resume data is not an object');
	});

	it('should have assertResumeDataShape reject incomplete payloads', () => {
		expect(() => {
			assertResumeDataShape({});
		}).toThrow('missing required top-level');
		expect(() => {
			assertResumeDataShape({
				name: 'n',
				about: 'a',
				contact: null,
				work: [],
				sideProjects: [],
			});
		}).toThrow('missing required collections');
	});

	it.each([
		['a name', { about: 'a' }],
		['an about', { name: 'n' }],
	])('should have assertResumeDataShape reject a payload without %s', (_label, fields) => {
		expect(() => {
			assertResumeDataShape({ ...fields, contact: {}, work: [], sideProjects: [] });
		}).toThrow('missing required top-level');
	});

	it.each([
		['a work entry without an id', [{}], [], 'without a kebab-case id: undefined'],
		['a work entry id with an underscore', [{ id: 'acme_2' }], [], 'without a kebab-case id: "acme_2"'],
		['a side project with a non kebab-case id', [], [{ id: 'My Project' }], 'without a kebab-case id: "My Project"'],
		['an id shared by a work entry and a side project', [{ id: 'acme' }], [{ id: 'acme' }], 'duplicate entry id: acme'],
	])('should have assertResumeDataShape reject %s', (_label, work, sideProjects, message) => {
		expect(() => {
			assertResumeDataShape({ name: 'n', about: 'a', contact: {}, work, sideProjects });
		}).toThrow(message);
	});

	it('should have assertResumeDataShape accept unique kebab-case ids', () => {
		expect(() => {
			assertResumeDataShape({
				name: 'n',
				about: 'a',
				contact: {},
				work: [{ id: 'acme-2' }],
				sideProjects: [{ id: 'lib' }],
			});
		}).not.toThrow();
	});

	it('should have assertResumeDataShape accept the LinkedIn-only keys', () => {
		expect(() => {
			assertResumeDataShape({
				name: 'n',
				about: 'a',
				contact: {},
				education: [{ school: 'S', linkedin: { page: '/school/s/', name: 'S' } }],
				work: [{ id: 'acme', linkedin: { page: '/company/acme/', name: 'ACME' } }],
				sideProjects: [
					{ id: 'lib', linkedin: { image: '/assets/projects/lib.png' } },
					{ id: 'tool', linkedin: {} },
				],
				linkedin: {
					skills: ['A', 'B', 'C'],
					topSkills: ['B', 'A'],
					follow: [
						{ page: '/company/acme/', name: 'ACME' },
						{ page: '/groups/25827/', name: 'Group' },
					],
				},
			});
		}).not.toThrow();
	});

	it.each([
		['without a follow list', { skills: ['A'], topSkills: [] }],
		['with exactly 100 skills', { skills: Array.from({ length: 100 }, (_, index) => `S${index}`), topSkills: [] }],
	])('should have assertResumeDataShape accept LinkedIn skills %s', (_label, linkedin) => {
		expect(() => {
			assertResumeDataShape({ name: 'n', about: 'a', contact: {}, work: [], sideProjects: [], linkedin });
		}).not.toThrow();
	});

	const page = (linkedin: unknown) => ({ work: [{ id: 'acme', linkedin }] });
	const skills = (linkedin: unknown) => ({ work: [], linkedin });
	it.each([
		['a page outside /company/ and /school/', page({ page: '/in/acme/', name: 'A' }), 'linkedin.page that is not'],
		['a page without its trailing slash', page({ page: '/company/acme', name: 'A' }), 'linkedin.page that is not'],
		['a linkedin that is not an object', page('acme'), 'linkedin.page that is not'],
		['a linkedin that is null', page(null), 'linkedin.page that is not'],
		['a page given as a list', page({ page: ['/company/acme/'], name: 'A' }), 'linkedin.page that is not'],
		['a page nested under another path', page({ page: '/in/company/acme/', name: 'A' }), 'linkedin.page that is not'],
		['a page with a blank name', page({ page: '/company/acme/', name: ' ' }), 'without a name: /company/acme/'],
		['a page without a name', page({ page: '/company/acme/' }), 'without a name: /company/acme/'],
		[
			'an education page on another path',
			{ work: [], education: [{ linkedin: { page: '/school/a/b/', name: 'S' } }] },
			'linkedin.page that is not',
		],
		[
			'a side project linkedin that is not an object',
			{ work: [], sideProjects: [{ id: 'lib', linkedin: null }] },
			'lib has a linkedin that is not an object',
		],
		[
			'a side project image named after another project',
			{ work: [], sideProjects: [{ id: 'lib', linkedin: { image: '/assets/projects/other.png' } }] },
			'lib has a linkedin.image outside /assets/projects/lib.<ext>',
		],
		[
			'a side project image given as a list',
			{ work: [], sideProjects: [{ id: 'lib', linkedin: { image: ['/assets/projects/lib.png'] } }] },
			'lib has a linkedin.image outside /assets/projects/lib.<ext>',
		],
		['skills that are not a list', skills({ skills: 'A', topSkills: [] }), 'skills and topSkills string lists'],
		[
			'a skill that is not a string',
			skills({ skills: ['A', ['B']], topSkills: [] }),
			'skills and topSkills string lists',
		],
		['an empty skill', skills({ skills: ['A', ''], topSkills: [] }), 'skills and topSkills string lists'],
		['no skills', skills({ skills: [], topSkills: [] }), 'must hold 1 to 100 skills, got 0'],
		[
			'more than 100 skills',
			skills({ skills: Array.from({ length: 101 }, (_, index) => `S${index}`), topSkills: [] }),
			'got 101',
		],
		['a duplicate skill', skills({ skills: ['A', 'A'], topSkills: [] }), 'duplicate skill'],
		[
			'more than 5 top skills',
			skills({ skills: ['A', 'B', 'C', 'D', 'E', 'F'], topSkills: ['A', 'B', 'C', 'D', 'E', 'F'] }),
			'at most 5 skills',
		],
		['a top skill missing from skills', skills({ skills: ['A'], topSkills: ['Z'] }), 'missing from linkedin.skills: Z'],
		[
			'a follow list that is not a list',
			skills({ skills: ['A'], topSkills: [], follow: 'acme' }),
			'follow must be a list',
		],
		[
			'a follow page on a person',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: '/in/someone/', name: 'P' }] }),
			'follow has a page that is not',
		],
		[
			'a follow entry that is null',
			skills({ skills: ['A'], topSkills: [], follow: [null] }),
			'follow has a page that is not',
		],
		[
			'a follow page given as a list',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: ['/company/acme/'], name: 'A' }] }),
			'follow has a page that is not',
		],
		[
			'a follow page nested under another path',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: '/in/company/acme/', name: 'A' }] }),
			'follow has a page that is not',
		],
		[
			'a follow page with a subpath',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: '/company/acme/about', name: 'A' }] }),
			'follow has a page that is not',
		],
		[
			'a follow entry with an empty name',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: '/company/acme/', name: '' }] }),
			'without a name: /company/acme/',
		],
		[
			'a follow entry with a blank name',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: '/company/acme/', name: ' ' }] }),
			'without a name: /company/acme/',
		],
		[
			'a follow entry without a name',
			skills({ skills: ['A'], topSkills: [], follow: [{ page: '/company/acme/' }] }),
			'without a name: /company/acme/',
		],
		[
			'a page followed twice',
			skills({
				skills: ['A'],
				topSkills: [],
				follow: [
					{ page: '/company/acme/', name: 'A' },
					{ page: '/company/acme/', name: 'B' },
				],
			}),
			'lists a page twice',
		],
	])('should have assertResumeDataShape reject %s', (_label, overrides, message) => {
		expect(() => {
			assertResumeDataShape({ name: 'n', about: 'a', contact: {}, sideProjects: [], ...overrides });
		}).toThrow(message);
	});

	it('should have assertSkillsCategoryMapShape reject invalid rows', () => {
		expect(() => {
			assertSkillsCategoryMapShape({});
		}).toThrow('not an array');
		expect(() => {
			assertSkillsCategoryMapShape([{ section: 1, skills: [] }]);
		}).toThrow('invalid entry');
	});

	it('should have assertMasterdataShape reject invalid defaults and options', () => {
		expect(() => {
			assertMasterdataShape({});
		}).toThrow('missing required sections');
		expect(() => {
			assertMasterdataShape({ options: validMasterdata.options });
		}).toThrow('missing required sections');
		expect(() => {
			assertMasterdataShape({ ...validMasterdata, default: { theme: 'system', showSkillsDetails: false } });
		}).toThrow('default.locale is invalid');
		expect(() => {
			assertMasterdataShape({
				default: { locale: '', theme: 'system', showSkillsDetails: false },
				options: { skills: { minScore: 0, maxItemsPerCategory: 1 } },
			});
		}).toThrow('default.locale is invalid');
		expect(() => {
			assertMasterdataShape({
				default: { locale: 'en', theme: 'nope', showSkillsDetails: false },
				options: { skills: { minScore: 0, maxItemsPerCategory: 1 } },
			});
		}).toThrow('default.theme is invalid');
		expect(() => {
			assertMasterdataShape({
				default: { locale: 'en', theme: 'system', showSkillsDetails: 'x' },
				options: { skills: { minScore: 0, maxItemsPerCategory: 1 } },
			} as unknown as ResumeMasterData);
		}).toThrow('default.showSkillsDetails is invalid');
		expect(() => {
			assertMasterdataShape({
				default: { locale: 'en', theme: 'system', showSkillsDetails: true },
				options: { skills: { minScore: '1', maxItemsPerCategory: 1 } },
			} as unknown as ResumeMasterData);
		}).toThrow('options.skills config is invalid');
		expect(() => {
			assertMasterdataShape({
				...validMasterdata,
				options: { skills: { minScore: 0, maxItemsPerCategory: '1' } },
			} as unknown as ResumeMasterData);
		}).toThrow('options.skills config is invalid');
	});

	it.each(['light', 'system'] as const)('should have assertMasterdataShape accept the %s theme', (theme) => {
		expect(() => {
			assertMasterdataShape({ ...validMasterdata, default: { ...validMasterdata.default, theme } });
		}).not.toThrow();
	});

	it('should have assertManualSkillsShape reject invalid manual skill rows', () => {
		expect(() => {
			assertManualSkillsShape(null);
		}).toThrow('must be an array');
		expect(() => {
			assertManualSkillsShape([{ section: 1, items: [] }]);
		}).toThrow('invalid section');
		expect(() => {
			assertManualSkillsShape([{ section: 's', items: 'x' }]);
		}).toThrow('invalid section');
		expect(() => {
			assertManualSkillsShape([{ section: 's', items: [{}] }]);
		}).toThrow('invalid item');
		expect(() => {
			assertManualSkillsShape([{ section: 's', items: [{ name: 1 }] }]);
		}).toThrow('invalid item');
	});
});
