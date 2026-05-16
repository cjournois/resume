import { resumeDataUrl, skillsCategoryMapUrl, uiStringsUrl } from '@/util/locale/locales';
import type { ResumeData, SkillsCategoryMap } from '@/util/types';
import {
	assertResumeDataShape,
	assertSkillsCategoryMapShape,
	finalizeResumeData,
	mergeMasterdata,
	type ResumeDataSource,
} from './resume-data-skills';
import { assertResumeUiPayload } from './resume-ui-validate';

const DEFAULT_LOCALE = 'en';
const DEFAULT_MASTERDATA_URL = '/data/masterdata.json';

const resumeDataPromiseCache = new Map<string, Promise<ResumeData>>();
const masterdataPayloadCache = new Map<string, Promise<unknown>>();

export function resetResumeDataLoadCaches(): void {
	resumeDataPromiseCache.clear();
	masterdataPayloadCache.clear();
}

async function fetchMasterdataPayload(masterdataUrl: string): Promise<unknown> {
	const cached = masterdataPayloadCache.get(masterdataUrl);
	if (cached) {
		return cached;
	}
	const next = (async () => {
		const response = await fetch(masterdataUrl);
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
	if (typeof payload !== 'object' || payload === null) {
		return null;
	}
	const record = payload as Record<string, unknown>;
	const fromNested =
		typeof record.default === 'object'
		&& record.default !== null
		&& typeof (record.default as { locale?: unknown }).locale === 'string'
			? (record.default as { locale: string }).locale
			: null;
	if (fromNested && fromNested.length > 0) {
		return fromNested;
	}
	return null;
}

export async function getMasterdataDefaultLocale(): Promise<string | null> {
	try {
		const payload = await fetchMasterdataPayload(DEFAULT_MASTERDATA_URL);
		return readDefaultLocaleFromPayload(payload);
	} catch {
		return null;
	}
}

async function fetchSkillsCategoryMapWithFallback(locale: string): Promise<SkillsCategoryMap[]> {
	const primary = skillsCategoryMapUrl(locale);
	const fallback = skillsCategoryMapUrl(DEFAULT_LOCALE);
	let response = await fetch(primary);
	if (!response.ok && primary !== fallback) {
		response = await fetch(fallback);
	}
	if (!response.ok) {
		throw new Error(
			`Failed to load skills category map from ${primary}${primary !== fallback ? ` or ${fallback}` : ''}`,
		);
	}
	const skillsCategoryMapPayload: unknown = await response.json();
	assertSkillsCategoryMapShape(skillsCategoryMapPayload);
	return skillsCategoryMapPayload;
}

async function fetchUiStringsWithFallback(locale: string): Promise<unknown> {
	const primary = uiStringsUrl(locale);
	const fallback = uiStringsUrl(DEFAULT_LOCALE);
	let response = await fetch(primary);
	if (!response.ok && primary !== fallback) {
		response = await fetch(fallback);
	}
	if (!response.ok) {
		throw new Error(
			`Failed to load UI strings from ${primary}${primary !== fallback ? ` or ${fallback}` : ''}`,
		);
	}
	return response.json();
}

export async function loadResumeDataForLocale(locale: string): Promise<ResumeData> {
	const resumeUrl = resumeDataUrl(locale);
	const cacheKey = `${resumeUrl}|locale:${locale}|${DEFAULT_MASTERDATA_URL}`;
	return getOrCreateResumeCachePromise(cacheKey, DEFAULT_MASTERDATA_URL, async () => {
		const [resumeResponse, masterdataPayload, skillsCategoryMap, uiRaw] = await Promise.all([
			fetch(resumeUrl),
			fetchMasterdataPayload(DEFAULT_MASTERDATA_URL),
			fetchSkillsCategoryMapWithFallback(locale),
			fetchUiStringsWithFallback(locale),
		]);

		if (!resumeResponse.ok) {
			throw new Error(`Failed to load resume data from ${resumeUrl}`);
		}

		const payload = await resumeResponse.json() as ResumeDataSource;
		assertResumeDataShape(payload);
		const masterdata = mergeMasterdata(masterdataPayload);
		const data = finalizeResumeData(payload, skillsCategoryMap, masterdata);
		const ui = assertResumeUiPayload(uiRaw);
		return { ...data, ui };
	});
}
