import { afterEach, describe, expect, it, vi } from 'vitest';
import { getViteSiteUrl } from '@/util/env/public-env';

describe('getViteSiteUrl', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('returns undefined when VITE_SITE_URL is missing', () => {
		vi.stubEnv('VITE_SITE_URL', undefined);
		expect(getViteSiteUrl()).toBeUndefined();
	});

	it('returns undefined for whitespace-only value', () => {
		vi.stubEnv('VITE_SITE_URL', '   ');
		expect(getViteSiteUrl()).toBeUndefined();
	});

	it('returns trimmed URL when set', () => {
		vi.stubEnv('VITE_SITE_URL', '  https://x.test/  ');
		expect(getViteSiteUrl()).toBe('https://x.test/');
	});
});
