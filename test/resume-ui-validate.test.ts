import { describe, expect, it } from 'vitest';
import { assertResumeUiPayload } from '@/util/resume/resume-ui-validate';
import { mockResumeUi } from './mock-resume-ui';

describe('assertResumeUiPayload', () => {
	it('rejects non-object root', () => {
		expect(() => { assertResumeUiPayload(null); }).toThrow('ui.json: root must be an object');
	});

	it('rejects missing page section', () => {
		expect(() => { assertResumeUiPayload({}); }).toThrow('ui.json: page must be an object');
	});

	it('rejects invalid commandKeywords array', () => {
		const bad = {
			...mockResumeUi,
			commandKeywords: {
				...mockResumeUi.commandKeywords,
				print: ['ok', 1] as unknown as string[],
			},
		};
		expect(() => { assertResumeUiPayload(bad); }).toThrow('ui.json: expected string[] at "print"');
	});
});
