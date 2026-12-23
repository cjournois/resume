import { describe, expect, it } from 'bun:test';
import { assertResumeUiPayload } from '@/util/resume/resume-ui-validate';
import { mockResumeUi } from './mock-resume-ui';

describe('assertResumeUiPayload', () => {
	it('should reject a non-object ui.json root', () => {
		expect(() => {
			assertResumeUiPayload(null);
		}).toThrow('ui.json: root must be an object');
	});

	it('should reject ui.json missing the page section', () => {
		expect(() => {
			assertResumeUiPayload({});
		}).toThrow('ui.json: page must be an object');
	});

	it.each([
		['page.printTitle', { page: { loadError: 'x', loading: 'y' } }, 'ui.json: expected string at "printTitle"'],
		[
			'page.printAvatar',
			{ page: { loadError: 'x', loading: 'y', printTitle: 'z' } },
			'ui.json: expected boolean at "printAvatar"',
		],
		['aria', { aria: undefined }, 'ui.json: aria must be an object'],
		['header', { header: undefined }, 'ui.json: header must be an object'],
		['summary', { summary: undefined }, 'ui.json: summary must be an object'],
		['period', { period: undefined }, 'ui.json: period must be an object'],
		['languages', { languages: undefined }, 'ui.json: languages must be an object'],
		['skills', { skills: undefined }, 'ui.json: skills must be an object'],
		['education', { education: undefined }, 'ui.json: education must be an object'],
		['sideProjects', { sideProjects: undefined }, 'ui.json: sideProjects must be an object'],
		['work', { work: undefined }, 'ui.json: work must be an object'],
		['command', { command: undefined }, 'ui.json: command must be an object'],
		['commandKeywords', { commandKeywords: undefined }, 'ui.json: commandKeywords must be an object'],
		['skills.sectionTitle', { skills: {} }, 'ui.json: expected string at "sectionTitle"'],
		['period.present', { period: {} }, 'ui.json: expected string at "present"'],
	])('should reject ui.json missing %s', (_label, override, message) => {
		expect(() => {
			assertResumeUiPayload({ ...mockResumeUi, ...override });
		}).toThrow(message);
	});

	it('should return exactly the known ui.json sections and keys', () => {
		const result = assertResumeUiPayload({ ...mockResumeUi, extra: 'ignored', summary: { sectionTitle: 'S', x: 1 } });
		expect(result).toEqual({ ...mockResumeUi, summary: { sectionTitle: 'S' } });
	});

	it('should reject commandKeywords entries that are not string arrays', () => {
		const bad = {
			...mockResumeUi,
			commandKeywords: {
				...mockResumeUi.commandKeywords,
				print: ['ok', 1] as unknown as string[],
			},
		};
		expect(() => {
			assertResumeUiPayload(bad);
		}).toThrow('ui.json: expected string[] at "print"');
	});
});

describe('assertResumeUiPayload per-key validation', () => {
	const cases = Object.entries(mockResumeUi).flatMap(([section, strings]) =>
		Object.entries(strings as Record<string, unknown>).map(([key, value]) => {
			const expected = Array.isArray(value) ? 'string[]' : typeof value;
			return [`${section}.${key}`, section, key, expected] as const;
		}),
	);

	it.each(cases)('should reject ui.json missing %s', (_label, section, key, expected) => {
		const sectionStrings = { ...(mockResumeUi as unknown as Record<string, Record<string, unknown>>)[section] };
		delete sectionStrings[key];
		expect(() => {
			assertResumeUiPayload({ ...mockResumeUi, [section]: sectionStrings });
		}).toThrow(`ui.json: expected ${expected} at "${key}"`);
	});

	it('should report the first invalid section in declaration order', () => {
		expect(() => {
			assertResumeUiPayload({ ...mockResumeUi, aria: undefined, commandKeywords: undefined });
		}).toThrow('ui.json: aria must be an object');
	});

	it('should report the first invalid key in declaration order', () => {
		expect(() => {
			assertResumeUiPayload({ ...mockResumeUi, page: { loadError: 'x' } });
		}).toThrow('ui.json: expected string at "loading"');
	});

	it('should reject a string value where a boolean is expected', () => {
		expect(() => {
			assertResumeUiPayload({ ...mockResumeUi, page: { ...mockResumeUi.page, printAvatar: 'yes' } });
		}).toThrow('ui.json: expected boolean at "printAvatar"');
	});

	it('should reject a non-array value where a string list is expected', () => {
		expect(() => {
			assertResumeUiPayload({ ...mockResumeUi, commandKeywords: { ...mockResumeUi.commandKeywords, theme: 'dark' } });
		}).toThrow('ui.json: expected string[] at "theme"');
	});
});
