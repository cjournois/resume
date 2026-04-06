export function getViteSiteUrl(): string | undefined {
	const env = import.meta.env as { readonly VITE_SITE_URL?: string };
	const value = env.VITE_SITE_URL;
	if (typeof value !== 'string') {
		return undefined;
	}

	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}
