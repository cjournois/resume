import { describe, expect, it } from 'vitest';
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
	it('assertResumeDataShape rejects non-objects', () => {
		expect(() => { assertResumeDataShape(null); }).toThrow('Resume data is not an object');
	});

	it('assertResumeDataShape rejects missing fields', () => {
		expect(() => { assertResumeDataShape({}); }).toThrow('missing required top-level');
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

	it('assertSkillsCategoryMapShape rejects invalid entries', () => {
		expect(() => { assertSkillsCategoryMapShape({}); }).toThrow('not an array');
		expect(() => { assertSkillsCategoryMapShape([{ section: 1, skills: [] }]); }).toThrow('invalid entry');
	});

	it('assertMasterdataShape rejects invalid display sections', () => {
		expect(() => { assertMasterdataShape({}); }).toThrow('missing required sections');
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

	it('assertMasterdataShape accepts valid masterdata', () => {
		expect(() => { assertMasterdataShape(validMasterdata); }).not.toThrow();
	});

	it('assertManualSkillsShape rejects invalid manual skills', () => {
		expect(() => { assertManualSkillsShape(null); }).toThrow('must be an array');
		expect(() => { assertManualSkillsShape([{ section: 's', items: [{ name: 1 }] }]); }).toThrow('invalid item');
	});
});
