import { RESUME_LOCALES } from 'virtual:resume-locales';

export function getResumeLocales(): readonly string[] {
	return RESUME_LOCALES;
}

export function resumeDataUrl(locale: string): string {
	return `/data/${locale}/resume.json`;
}

export function skillsCategoryMapUrl(locale: string): string {
	return `/data/${locale}/skills-categories.json`;
}

export function uiStringsUrl(locale: string): string {
	return `/data/${locale}/ui.json`;
}

export function pathnameForLocale(locale: string): string {
	return `/${locale}`;
}

export function parseLocaleFromPathname(pathname: string, locales: readonly string[]): string | null {
	const segment = pathname.split('/').filter(Boolean)[0];
	return segment && locales.includes(segment) ? segment : null;
}

export interface ResolveResumeLocaleOptions {
	readonly locales: readonly string[];
	readonly fromPath: string | null;
	readonly fromStorage: string | null;
	readonly fromBrowser?: string | null;
	readonly masterdataDefault?: string | null;
	readonly useBrowser?: boolean;
}

export function resolveResumeLocale(options: ResolveResumeLocaleOptions): string {
	const {
		locales,
		fromPath,
		fromStorage,
		fromBrowser,
		masterdataDefault,
		useBrowser = true,
	} = options;
	if (locales.length === 0) {
		return 'en';
	}

	const pick = (code: string | null | undefined): string | null => {
		if (!code) {
			return null;
		}
		return locales.includes(code) ? code : null;
	};

	const pickBrowser = (code: string | null | undefined): string | null => {
		if (!code) {
			return null;
		}
		const normalized = code.toLowerCase();
		const exact = locales.find((locale) => locale.toLowerCase() === normalized);
		if (exact) {
			return exact;
		}
		const base = normalized.split('-')[0];
		const baseLocale = locales.find((locale) => locale.toLowerCase() === base);
		return baseLocale ?? null;
	};

	const fromEnglish = pick('en');
	const browserPick = useBrowser ? pickBrowser(fromBrowser) : null;

	return pick(fromStorage)
		?? browserPick
		?? pick(masterdataDefault)
		?? pick(fromPath)
		?? fromEnglish
		?? locales[0];
}

const SCHEMA_LANGUAGE_BY_LOCALE: Record<string, string> = {
	en: 'en-US',
	fr: 'fr-FR',
	ko: 'ko-KR',
};

export function localeToSchemaLanguage(locale: string): string {
	if (SCHEMA_LANGUAGE_BY_LOCALE[locale]) {
		return SCHEMA_LANGUAGE_BY_LOCALE[locale];
	}
	if (locale.includes('-')) {
		return locale;
	}
	return `${locale}-${locale.toUpperCase()}`;
}

const LOCALE_DISPLAY_LABELS: Record<string, string> = {
	en: 'English',
	fr: 'Français',
	ko: '한국어',
};

export function localeDisplayLabel(locale: string): string {
	return LOCALE_DISPLAY_LABELS[locale] ?? locale;
}
