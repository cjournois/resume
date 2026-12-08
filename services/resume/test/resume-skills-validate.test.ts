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
		['a work entry without an id', [{}], [], 'without a kebab-case id: undefined'],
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
	});

	it('should have assertMasterdataShape accept well-formed masterdata', () => {
		expect(() => {
			assertMasterdataShape(validMasterdata);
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
