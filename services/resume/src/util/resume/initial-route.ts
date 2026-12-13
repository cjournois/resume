import { getResumeLocales, parseResumePathname } from '@/util/locale/locales';
import type { ResumeData } from '@/util/types';
import { loadResumeDataForLocale, type ResumeFetch } from './resume-data';

export interface InitialResumeRoute {
	readonly data: ResumeData;
	readonly locale: string;
	readonly view: string | null;
}

export async function loadInitialRoute(pathname: string, fetcher?: ResumeFetch): Promise<InitialResumeRoute | null> {
	const { locale, view } = parseResumePathname(pathname, getResumeLocales());
	if (!locale) {
		return null;
	}
	return { data: await loadResumeDataForLocale(locale, view, fetcher), locale, view };
}
