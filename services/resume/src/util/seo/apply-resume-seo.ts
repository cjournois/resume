import { localeToSchemaLanguage } from '@/util/locale/locales';
import { primaryResumeSummary } from '@/util/resume';
import type { ResumeData } from '@/util/types';
import { buildResumeCanonicalUrl } from './canonical-url';
import { upsertCanonical, upsertJsonLd, upsertMeta } from './document-head';
import { truncateMetaDescription } from './meta-description';
import { generateResumeStructuredData, generateWebPageStructuredData } from './structured-data';

export interface ApplyResumeSeoOptions {
	readonly schemaLanguage: string;
	readonly locale: string;
	readonly locales: readonly string[];
	readonly defaultLocale: string;
}

const DEFAULT_TITLE = 'C. Journois | Portfolio';
const DEFAULT_DESCRIPTION = 'Professional resume and portfolio.';
const SITE_NAME = 'Portfolio';
const DEFAULT_OG_IMAGE_PATH = '/favicon.svg';
const RESUME_JSON_LD_ID = 'resume-structured-data';
const WEBPAGE_JSON_LD_ID = 'webpage-structured-data';

function absoluteUrlFromBase(baseUrl: string | undefined, path: string): string | undefined {
	if (!baseUrl) {
		return undefined;
	}

	try {
		return new URL(path, baseUrl).toString();
	} catch {
		return undefined;
	}
}

function openGraphImageOrigin(resumeData: ResumeData, canonicalUrl: string): string | undefined {
	try {
		return new URL(canonicalUrl).origin;
	} catch {
		return resumeData.personalWebsiteUrl;
	}
}

function pickOpenGraphImage(resumeData: ResumeData, canonicalUrl: string): string | undefined {
	const avatar = resumeData.avatarUrl.trim();
	if (avatar.startsWith('https://') || avatar.startsWith('http://')) {
		return avatar;
	}

	const base = openGraphImageOrigin(resumeData, canonicalUrl);
	return absoluteUrlFromBase(base, DEFAULT_OG_IMAGE_PATH);
}

function openGraphLocaleTag(locale: string): string {
	return localeToSchemaLanguage(locale).replace('-', '_');
}

function clearHreflangAlternates(): void {
	for (const el of document.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
		el.remove();
	}
}

function setHreflangAlternates(locales: readonly string[], defaultLocale: string): void {
	clearHreflangAlternates();

	for (const loc of locales) {
		const link = document.createElement('link');
		link.setAttribute('rel', 'alternate');
		link.setAttribute('hreflang', loc);
		link.setAttribute('href', buildResumeCanonicalUrl(loc));
		document.head.append(link);
	}

	const xDefault = document.createElement('link');
	xDefault.setAttribute('rel', 'alternate');
	xDefault.setAttribute('hreflang', 'x-default');
	xDefault.setAttribute('href', buildResumeCanonicalUrl(defaultLocale));
	document.head.append(xDefault);
}

export function applyResumeSeo(resumeData: ResumeData, options: ApplyResumeSeoOptions): void {
	const {
		schemaLanguage,
		locale,
		locales,
		defaultLocale,
	} = options;

	const canonicalUrl = buildResumeCanonicalUrl(locale);
	const rawDescription = primaryResumeSummary(resumeData) || DEFAULT_DESCRIPTION;
	const description = truncateMetaDescription(rawDescription);
	const ogImage = pickOpenGraphImage(resumeData, canonicalUrl);
	const ogPrimaryLocale = openGraphLocaleTag(locale);
	const ogAlternateLocales = locales.filter((code) => code !== locale).map(openGraphLocaleTag);

	document.title = DEFAULT_TITLE;

	upsertCanonical(canonicalUrl);
	setHreflangAlternates(locales, defaultLocale);

	upsertMeta('meta[name="description"]', {
		name: 'description',
		content: description,
	});
	upsertMeta('meta[name="author"]', {
		name: 'author',
		content: resumeData.name,
	});
	upsertMeta('meta[name="robots"]', {
		name: 'robots',
		content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
	});
	upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'profile' });
	upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME });
	upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: ogPrimaryLocale });
	for (const el of document.head.querySelectorAll('meta[property="og:locale:alternate"]')) {
		el.remove();
	}

	for (const alt of ogAlternateLocales) {
		const meta = document.createElement('meta');
		meta.setAttribute('property', 'og:locale:alternate');
		meta.setAttribute('content', alt);
		document.head.append(meta);
	}
	upsertMeta('meta[property="og:title"]', { property: 'og:title', content: DEFAULT_TITLE });
	upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
	upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
	if (ogImage) {
		upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage });
		upsertMeta('meta[property="og:image:alt"]', {
			property: 'og:image:alt',
			content: `${resumeData.name} — ${resumeData.about}`,
		});
	}
	upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
	upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: DEFAULT_TITLE });
	upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
	if (ogImage) {
		upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: ogImage });
	}

	upsertJsonLd(RESUME_JSON_LD_ID, generateResumeStructuredData(resumeData));
	upsertJsonLd(WEBPAGE_JSON_LD_ID, generateWebPageStructuredData(resumeData, schemaLanguage));
}
