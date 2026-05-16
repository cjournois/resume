import { describe, expect, it } from 'bun:test';
import { cn } from '../src/util/utils';

describe('cn', () => {
	it('should resolve conflicting tailwind utilities to the winning class', () => {
		expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
	});
});
