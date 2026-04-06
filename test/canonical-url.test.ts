import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildResumeCanonicalUrl } from '@/util/seo/canonical-url';
import { getViteSiteUrl } from '@/util/env/public-env';

vi.mock('@/util/env/public-env', () => ({
	getViteSiteUrl: vi.fn(),
}));

describe('buildResumeCanonicalUrl', () => {
	beforeEach(() => {
		vi.mocked(getViteSiteUrl).mockReset();
	});

	it('uses configured site URL origin when valid', () => {
		vi.mocked(getViteSiteUrl).mockReturnValue('https://example.com/base/');
		expect(buildResumeCanonicalUrl('fr')).toBe('https://example.com/fr');
	});

	it('falls back to window.location when site URL is not set', () => {
		vi.mocked(getViteSiteUrl).mockReturnValue(undefined);
		expect(buildResumeCanonicalUrl('ko')).toMatch(/\/ko$/);
	});

	it('falls back when site URL cannot be parsed', () => {
		vi.mocked(getViteSiteUrl).mockReturnValue('http://[');
		expect(buildResumeCanonicalUrl('en')).toMatch(/\/en$/);
	});
});
