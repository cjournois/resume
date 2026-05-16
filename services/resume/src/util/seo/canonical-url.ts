import { getViteSiteUrl } from '@/util/env/public-env';

export function buildResumeCanonicalUrl(locale: string): string {
	const raw = getViteSiteUrl();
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
