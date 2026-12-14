import { describe, expect, it } from 'bun:test';
import { formatPhone } from '@/util/format/phone';

describe('formatPhone', () => {
	it.each([
		['+33768212580', '+33 7 68 21 25 80'],
		['+33 7 68 21 25 80', '+33 7 68 21 25 80'],
		['+33.1.23.45.67.89', '+33 1 23 45 67 89'],
		['+1 415 555 0100', '+1 415 555 0100'],
		['0768212580', '0768212580'],
	])('should print %p as %p', (tel, expected) => {
		expect(formatPhone(tel)).toBe(expected);
	});
});
