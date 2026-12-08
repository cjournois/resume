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

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function resumeHeadToHtml(head: ResumeHead, indent = '    '): string {
	const meta = (key: 'name' | 'property', name: string, content: string) =>
		`<meta ${key}="${name}" content="${escapeHtml(content)}" />`;

	const lines = [
		`<title>${escapeHtml(head.title)}</title>`,
		meta('name', 'description', head.description),
		meta('name', 'author', head.author),
		...(head.noindex ? [meta('name', 'robots', 'noindex')] : []),
		`<link rel="canonical" href="${escapeHtml(head.canonicalUrl)}" />`,
		...head.alternates.map(
			(alt) => `<link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" />`,
		),
		meta('property', 'og:title', head.title),
		meta('property', 'og:description', head.description),
		meta('property', 'og:url', head.canonicalUrl),
		meta('property', 'og:locale', head.ogLocale),
		...head.ogLocaleAlternates.map((alt) => meta('property', 'og:locale:alternate', alt)),
		meta('property', 'og:image', head.ogImage),
		meta('property', 'og:image:alt', head.ogImageAlt),
		meta('name', 'twitter:title', head.title),
		meta('name', 'twitter:description', head.description),
		meta('name', 'twitter:image', head.ogImage),
	];

	return lines.map((line) => `${indent}${line}`).join('\n');
}
