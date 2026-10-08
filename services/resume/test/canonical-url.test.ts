import { afterEach, describe, expect, it } from 'bun:test';
import { buildResumeCanonicalUrl } from '@/util/seo/canonical-url';

describe('buildResumeCanonicalUrl', () => {
	const originalSiteUrl = process.env.VITE_SITE_URL;

	afterEach(() => {
		if (originalSiteUrl === undefined) {
			delete process.env.VITE_SITE_URL;
		} else {
			process.env.VITE_SITE_URL = originalSiteUrl;
		}
		window.history.replaceState(null, '', '/');
	});

	it('should use the configured site URL origin when valid', () => {
		process.env.VITE_SITE_URL = 'https://example.com/base/';

		expect(buildResumeCanonicalUrl('fr')).toBe('https://example.com/fr');
	});

	it('should fall back to the current origin without query or hash when the site URL is not set', () => {
		delete process.env.VITE_SITE_URL;
		window.history.replaceState(null, '', '/en?ref=x#top');

		expect(buildResumeCanonicalUrl('ko')).toBe('https://resume.example.com/ko');
	});

	it('should fall back to the current origin when the site URL cannot be parsed', () => {
		process.env.VITE_SITE_URL = 'http://[';

		expect(buildResumeCanonicalUrl('en')).toBe('https://resume.example.com/en');
	});
});
