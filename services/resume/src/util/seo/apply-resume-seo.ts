import type { ResumeData } from '@/util/types';
import { resolveSiteOrigin } from './canonical-url';
import { upsertCanonical, upsertJsonLd, upsertMeta } from './document-head';
import { buildResumeHead, type ResumeHeadAlternate } from './resume-head';
import { generateResumeStructuredData, generateWebPageStructuredData } from './structured-data';

export interface ApplyResumeSeoOptions {
	readonly schemaLanguage: string;
	readonly locale: string;
	readonly locales: readonly string[];
	readonly defaultLocale: string;
	readonly view?: string | null;
}

const SITE_NAME = 'Portfolio';
const RESUME_JSON_LD_ID = 'resume-structured-data';
const WEBPAGE_JSON_LD_ID = 'webpage-structured-data';

function setHreflangAlternates(alternates: readonly ResumeHeadAlternate[]): void {
	for (const el of document.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
		el.remove();
	}

	for (const { hreflang, href } of alternates) {
		const link = document.createElement('link');
		link.setAttribute('rel', 'alternate');
		link.setAttribute('hreflang', hreflang);
		link.setAttribute('href', href);
		document.head.append(link);
	}
}

function setOpenGraphLocaleAlternates(alternates: readonly string[]): void {
	for (const el of document.head.querySelectorAll('meta[property="og:locale:alternate"]')) {
		el.remove();
	}

	for (const alt of alternates) {
		const meta = document.createElement('meta');
		meta.setAttribute('property', 'og:locale:alternate');
		meta.setAttribute('content', alt);
		document.head.append(meta);
	}
}

export function applyResumeSeo(resumeData: ResumeData, options: ApplyResumeSeoOptions): void {
	const { schemaLanguage, locale, locales, defaultLocale, view } = options;
	const head = buildResumeHead(resumeData, { origin: resolveSiteOrigin(), locale, locales, defaultLocale, view });

	document.title = head.title;

	upsertCanonical(head.canonicalUrl);
	setHreflangAlternates(head.alternates);

	upsertMeta('meta[name="description"]', { name: 'description', content: head.description });
	upsertMeta('meta[name="author"]', { name: 'author', content: head.author });
	upsertMeta('meta[name="robots"]', {
		name: 'robots',
		content: head.noindex ? 'noindex' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
	});
	upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'profile' });
	upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME });
	upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: head.ogLocale });
	setOpenGraphLocaleAlternates(head.ogLocaleAlternates);
	upsertMeta('meta[property="og:title"]', { property: 'og:title', content: head.title });
	upsertMeta('meta[property="og:description"]', { property: 'og:description', content: head.description });
	upsertMeta('meta[property="og:url"]', { property: 'og:url', content: head.canonicalUrl });
	upsertMeta('meta[property="og:image"]', { property: 'og:image', content: head.ogImage });
	upsertMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: head.ogImageAlt });
	upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
	upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: head.title });
	upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: head.description });
	upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: head.ogImage });

	upsertJsonLd(RESUME_JSON_LD_ID, generateResumeStructuredData(resumeData));
	upsertJsonLd(WEBPAGE_JSON_LD_ID, generateWebPageStructuredData(resumeData, schemaLanguage));
}
