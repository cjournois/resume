import { describe, expect, it } from 'bun:test';
import { mountApp } from '@/mount';

describe('mountApp', () => {
	it('should refuse to mount when there is no root element', () => {
		expect(() => {
			mountApp(null);
		}).toThrow('Missing #root element');
	});
});
