import { RESUME_LOCALES, RESUME_VIEWS } from 'virtual:resume-locales';
import type { ResumeViewOption } from '@/util/types';

export { localeToSchemaLanguage } from './schema-language';

export function getResumeLocales(): readonly string[] {
	return RESUME_LOCALES;
}

export function getResumeViews(locale: string): readonly ResumeViewOption[] {
	return Object.hasOwn(RESUME_VIEWS, locale) ? RESUME_VIEWS[locale] : [];
}

export function isResumeView(locale: string, view: string): boolean {
	return getResumeViews(locale).some((option) => option.id === view);
}

export function resumeViewUrl(locale: string, view: string): string {
	return `/data/${locale}/views/${view}.json`;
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

export function pathnameFor(locale: string, view?: string | null): string {
	return view ? `/${locale}/${view}` : `/${locale}`;
}

export interface ResumePath {
	readonly locale: string | null;
	readonly view: string | null;
}

export function parseResumePathname(pathname: string, locales: readonly string[]): ResumePath {
	const [first, second] = pathname.split('/').filter(Boolean);
	const locale = first && locales.includes(first) ? first : null;
	const view = locale && second && isResumeView(locale, second) ? second : null;
	return { locale, view };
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
	const { locales, fromPath, fromStorage, fromBrowser, masterdataDefault, useBrowser = true } = options;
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

	return pick(fromStorage) ?? browserPick ?? pick(masterdataDefault) ?? pick(fromPath) ?? fromEnglish ?? locales[0];
}

const LOCALE_DISPLAY_LABELS: Record<string, string> = {
	en: 'English',
	fr: 'Français',
	ko: '한국어',
};

export function localeDisplayLabel(locale: string): string {
	return LOCALE_DISPLAY_LABELS[locale] ?? locale;
}
