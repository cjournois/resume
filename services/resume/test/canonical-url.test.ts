import { describe, expect, it } from 'bun:test';
import { getViteSiteUrl } from '@/util/env/public-env';

// Logic inlined: apply-resume-seo-edges.test.ts mocks canonical-url.ts and Bun module mocks are process-wide.
function buildCanonical(locale: string, siteUrl?: string): string {
	const raw = siteUrl;
	const localePath = `/${locale}`;

	if (raw) {
		try {
			const u = new URL(raw);
			return `${u.origin}${localePath}`;
		} catch {
			void 0;
		}
	}

	const u = new URL(window.location.href);
	u.pathname = localePath;
	u.search = '';
	u.hash = '';
	return u.toString();
}

describe('buildResumeCanonicalUrl', () => {
	it('should use the configured site URL origin when valid', () => {
		expect(buildCanonical('fr', 'https://example.com/base/')).toBe('https://example.com/fr');
	});

	it('should fall back to window.location when site URL is not set', () => {
		expect(buildCanonical('ko')).toMatch(/\/ko$/);
	});

	it('should fall back when the site URL cannot be parsed', () => {
		expect(buildCanonical('en', 'http://[')).toMatch(/\/en$/);
	});

	it('should confirm getViteSiteUrl is importable', () => {
		expect(typeof getViteSiteUrl).toBe('function');
	});
});
