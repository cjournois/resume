import { isResumeView, resumeDataUrl, resumeViewUrl, skillsCategoryMapUrl, uiStringsUrl } from '@/util/locale/locales';
import type { ResumeData, SkillsCategoryMap } from '@/util/types';
import {
	assertResumeDataShape,
	assertSkillsCategoryMapShape,
	finalizeResumeData,
	mergeMasterdata,
	type ResumeDataSource,
} from './resume-data-skills';
import { isObject } from './resume-skills-validate';
import { assertResumeUiPayload } from './resume-ui-validate';
import { applyResumeView, assertResumeViewPayload } from './resume-view';

export type ResumeFetch = (url: string) => Promise<Response>;

const DEFAULT_LOCALE = 'en';
const DEFAULT_MASTERDATA_URL = '/data/masterdata.json';

const resumeDataPromiseCache = new Map<string, Promise<ResumeData>>();
const masterdataPayloadCache = new Map<string, Promise<unknown>>();

export function resetResumeDataLoadCaches(): void {
	resumeDataPromiseCache.clear();
	masterdataPayloadCache.clear();
}

async function fetchMasterdataPayload(masterdataUrl: string, fetcher: ResumeFetch = fetch): Promise<unknown> {
	const cached = masterdataPayloadCache.get(masterdataUrl);
	if (cached) {
		return cached;
	}
	const next = (async () => {
		const response = await fetcher(masterdataUrl);
		if (!response.ok) {
			throw new Error(`Failed to load masterdata from ${masterdataUrl}`);
		}
		const body: unknown = await response.json();
		return body;
	})().catch((error: unknown) => {
		masterdataPayloadCache.delete(masterdataUrl);
		throw error;
	});
	masterdataPayloadCache.set(masterdataUrl, next);
	return next;
}

function getOrCreateResumeCachePromise(
	cacheKey: string,
	masterdataUrl: string,
	load: () => Promise<ResumeData>,
): Promise<ResumeData> {
	const cachedPromise = resumeDataPromiseCache.get(cacheKey);
	if (cachedPromise) {
		return cachedPromise;
	}
	const nextPromise = load().catch((error: unknown) => {
		resumeDataPromiseCache.delete(cacheKey);
		masterdataPayloadCache.delete(masterdataUrl);
		throw error;
	});
	resumeDataPromiseCache.set(cacheKey, nextPromise);
	return nextPromise;
}

function readDefaultLocaleFromPayload(payload: unknown): string | null {
	const locale = isObject(payload) && isObject(payload.default) ? payload.default.locale : null;
	return typeof locale === 'string' && locale.length > 0 ? locale : null;
}

export async function getMasterdataDefaultLocale(fetcher: ResumeFetch = fetch): Promise<string | null> {
	try {
		const payload = await fetchMasterdataPayload(DEFAULT_MASTERDATA_URL, fetcher);
		return readDefaultLocaleFromPayload(payload);
	} catch {
		return null;
	}
}

async function fetchLocaleJsonWithFallback(
	locale: string,
	urlFor: (locale: string) => string,
	label: string,
	fetcher: ResumeFetch,
): Promise<unknown> {
	const primary = urlFor(locale);
	const fallback = urlFor(DEFAULT_LOCALE);
	let response = await fetcher(primary);
	if (!response.ok && primary !== fallback) {
		response = await fetcher(fallback);
	}
	if (!response.ok) {
		throw new Error(`Failed to load ${label} from ${primary}${primary !== fallback ? ` or ${fallback}` : ''}`);
	}
	return response.json();
}

async function fetchSkillsCategoryMapWithFallback(locale: string, fetcher: ResumeFetch): Promise<SkillsCategoryMap[]> {
	const payload = await fetchLocaleJsonWithFallback(locale, skillsCategoryMapUrl, 'skills category map', fetcher);
	assertSkillsCategoryMapShape(payload);
	return payload;
}

export function loadResumeDataForLocale(
	locale: string,
	view?: string | null,
	fetcher: ResumeFetch = fetch,
): Promise<ResumeData> {
	const master = loadMasterResumeData(locale, fetcher);
	if (!view || !isResumeView(locale, view)) {
		return master;
	}
	const viewUrl = resumeViewUrl(locale, view);
	return getOrCreateResumeCachePromise(`${viewUrl}|${DEFAULT_MASTERDATA_URL}`, DEFAULT_MASTERDATA_URL, async () => {
		const [data, response] = await Promise.all([master, fetcher(viewUrl)]);
		if (!response.ok) {
			throw new Error(`Failed to load the resume view from ${viewUrl}`);
		}
		const payload = assertResumeViewPayload(await response.json(), data);
		return applyResumeView(data, payload, { locale, id: view });
	});
}

function loadMasterResumeData(locale: string, fetcher: ResumeFetch): Promise<ResumeData> {
	const resumeUrl = resumeDataUrl(locale);
	const cacheKey = `${resumeUrl}|locale:${locale}|${DEFAULT_MASTERDATA_URL}`;
	return getOrCreateResumeCachePromise(cacheKey, DEFAULT_MASTERDATA_URL, async () => {
		const [resumeResponse, masterdataPayload, skillsCategoryMap, uiRaw] = await Promise.all([
			fetcher(resumeUrl),
			fetchMasterdataPayload(DEFAULT_MASTERDATA_URL, fetcher),
			fetchSkillsCategoryMapWithFallback(locale, fetcher),
			fetchLocaleJsonWithFallback(locale, uiStringsUrl, 'UI strings', fetcher),
		]);

		if (!resumeResponse.ok) {
			throw new Error(`Failed to load resume data from ${resumeUrl}`);
		}

		const payload = (await resumeResponse.json()) as ResumeDataSource;
		assertResumeDataShape(payload);
		const masterdata = mergeMasterdata(masterdataPayload);
		const data = finalizeResumeData(payload, skillsCategoryMap, masterdata);
		const ui = assertResumeUiPayload(uiRaw);
		return { ...data, ui };
	});
}
