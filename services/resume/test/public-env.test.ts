import { describe, expect, it } from 'bun:test';
import { getViteSiteUrl, normalizeViteSiteUrlInput } from '@/util/env/public-env';

describe('getViteSiteUrl', () => {
	it('should return undefined when VITE_SITE_URL is not set for the test bundle', () => {
		expect(getViteSiteUrl()).toBeUndefined();
	});
});

describe('normalizeViteSiteUrlInput', () => {
	it('should return undefined when the value is missing', () => {
		expect(normalizeViteSiteUrlInput(undefined)).toBeUndefined();
	});

	it('should return undefined for whitespace-only input', () => {
		expect(normalizeViteSiteUrlInput('   ')).toBeUndefined();
	});

	it('should return a trimmed URL when a value is set', () => {
		expect(normalizeViteSiteUrlInput('  https://x.test/  ')).toBe('https://x.test/');
	});
});
