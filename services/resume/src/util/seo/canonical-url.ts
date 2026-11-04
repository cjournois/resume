import { getViteSiteUrl } from '@/util/env/public-env';
import { resumePageUrl } from './resume-head';

export function resolveSiteOrigin(): string {
	const raw = getViteSiteUrl();

	if (raw) {
		try {
			return new URL(raw).origin;
		} catch {
			void 0;
		}
	}

	return window.location.origin;
}

export function buildResumeCanonicalUrl(locale: string): string {
	return resumePageUrl(resolveSiteOrigin(), locale);
}
