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
