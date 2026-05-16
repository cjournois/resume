/** Trims and validates `VITE_SITE_URL`-style values (used by `getViteSiteUrl` and tests). */
export function normalizeViteSiteUrlInput(raw: unknown): string | undefined {
	if (typeof raw !== 'string') {
		return undefined;
	}
	const trimmed = raw.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

export function getViteSiteUrl(): string | undefined {
	const env = import.meta.env as { readonly VITE_SITE_URL?: string };
	return normalizeViteSiteUrlInput(env.VITE_SITE_URL);
}
