export function upsertMeta(selector: string, attrs: Record<string, string>): void {
	let element = document.head.querySelector<HTMLMetaElement>(selector);
	if (!element) {
		element = document.createElement('meta');
		document.head.append(element);
	}

	for (const [key, value] of Object.entries(attrs)) {
		element.setAttribute(key, value);
	}
}

export function upsertCanonical(url: string): void {
	let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
	if (!canonical) {
		canonical = document.createElement('link');
		canonical.setAttribute('rel', 'canonical');
		document.head.append(canonical);
	}

	canonical.setAttribute('href', url);
}

export function upsertJsonLd(scriptId: string, payload: unknown): void {
	let script = document.head.querySelector<HTMLScriptElement>(`script#${scriptId}`);
	if (!script) {
		script = document.createElement('script');
		script.id = scriptId;
		script.type = 'application/ld+json';
		document.head.append(script);
	}

	script.textContent = JSON.stringify(payload);
}
