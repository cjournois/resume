import type { PageHead } from '@cjournois/vite-seo-ts';
import type { ResumeData } from '@/util/types';
import { localeToSchemaLanguage } from '../locale/schema-language';
import { primaryResumeSummary } from '../resume/resume-summary';
import { truncateMetaDescription } from './meta-description';

export const RESUME_OG_IMAGE_PATH = '/assets/og-image.png';

export type ResumeHeadSource = Pick<ResumeData, 'name' | 'about' | 'summary'>;

export interface ResumeHeadOptions {
	readonly origin: string;
	readonly locale: string;
	readonly locales: readonly string[];
	readonly defaultLocale: string;
	readonly view?: string | null;
}

export interface ResumeHeadAlternate {
	readonly hreflang: string;
	readonly href: string;
}

export interface ResumeHead {
	readonly lang: string;
	readonly title: string;
	readonly description: string;
	readonly author: string;
	readonly canonicalUrl: string;
	readonly alternates: readonly ResumeHeadAlternate[];
	readonly ogLocale: string;
	readonly ogLocaleAlternates: readonly string[];
	readonly ogImage: string;
	readonly ogImageAlt: string;
	readonly noindex: boolean;
}

export function resumePageUrl(origin: string, locale: string, view?: string | null): string {
	return view ? `${origin}/${locale}/${view}` : `${origin}/${locale}`;
}

function openGraphLocaleTag(locale: string): string {
	return localeToSchemaLanguage(locale).replace('-', '_');
}

export function buildResumeHead(resume: ResumeHeadSource, options: ResumeHeadOptions): ResumeHead {
	const { origin, locale, locales, defaultLocale, view } = options;
	const title = `${resume.name} | ${resume.about}`;

	return {
		lang: locale,
		title,
		description: truncateMetaDescription(primaryResumeSummary(resume)),
		author: resume.name,
		canonicalUrl: resumePageUrl(origin, locale, view),
		alternates: view
			? []
			: [
					...locales.map((code) => ({ hreflang: code, href: resumePageUrl(origin, code) })),
					{ hreflang: 'x-default', href: resumePageUrl(origin, defaultLocale) },
				],
		ogLocale: openGraphLocaleTag(locale),
		ogLocaleAlternates: locales.filter((code) => code !== locale).map(openGraphLocaleTag),
		ogImage: `${origin}${RESUME_OG_IMAGE_PATH}`,
		ogImageAlt: `${resume.name} — ${resume.about}`,
		noindex: Boolean(view),
	};
}

export function toPageHead(head: ResumeHead, jsonLd: readonly object[]): PageHead {
	return {
		lang: head.lang,
		title: head.title,
		description: head.description,
		author: head.author,
		canonicalUrl: head.canonicalUrl,
		alternates: head.alternates,
		noindex: head.noindex,
		ogLocale: head.ogLocale,
		ogLocaleAlternates: head.ogLocaleAlternates,
		image: { url: head.ogImage, alt: head.ogImageAlt },
		jsonLd,
	};
}
