import { describe, expect, it } from 'vitest';
import {
	getResumeLocales,
	localeDisplayLabel,
	localeToSchemaLanguage,
	parseLocaleFromPathname,
	pathnameForLocale,
	resolveResumeLocale,
} from '@/util/locale/locales';

describe('locales', () => {
	it('exposes build-time resume locales from the virtual module', () => {
		expect(getResumeLocales()).toEqual(['en', 'fr']);
	});

	it('pathnameForLocale builds /{locale}', () => {
		expect(pathnameForLocale('en')).toBe('/en');
		expect(pathnameForLocale('fr')).toBe('/fr');
	});

	it('parseLocaleFromPathname reads only the first path segment as locale', () => {
		const locales = ['en', 'fr'] as const;
		expect(parseLocaleFromPathname('/en', locales)).toBe('en');
		expect(parseLocaleFromPathname('/fr', locales)).toBe('fr');
		expect(parseLocaleFromPathname('/', locales)).toBeNull();
		expect(parseLocaleFromPathname('', locales)).toBeNull();
		expect(parseLocaleFromPathname('/other', locales)).toBeNull();
	});

	it('resolveResumeLocale prefers storage, then browser, then masterdata, then path, then en', () => {
		const locales = ['en', 'fr'];
		expect(
			resolveResumeLocale({
				locales,
				fromPath: 'fr',
				fromStorage: 'en',
				masterdataDefault: 'fr',
			}),
		).toBe('en');
		expect(
			resolveResumeLocale({
				locales,
				fromPath: 'xx',
				fromStorage: 'fr',
				masterdataDefault: 'en',
			}),
		).toBe('fr');
		expect(
			resolveResumeLocale({
				locales,
				fromPath: null,
				fromStorage: null,
				fromBrowser: 'fr-FR',
				masterdataDefault: 'en',
			}),
		).toBe('fr');
		expect(
			resolveResumeLocale({
				locales,
				fromPath: null,
				fromStorage: null,
				masterdataDefault: 'fr',
			}),
		).toBe('fr');
		expect(
			resolveResumeLocale({
				locales,
				fromPath: 'fr',
				fromStorage: null,
				fromBrowser: null,
				masterdataDefault: 'en',
			}),
		).toBe('en');
		expect(
			resolveResumeLocale({
				locales,
				fromPath: 'fr',
				fromStorage: null,
				fromBrowser: null,
				masterdataDefault: 'xx',
			}),
		).toBe('fr');
		expect(
			resolveResumeLocale({
				locales,
				fromPath: null,
				fromStorage: null,
				masterdataDefault: 'xx',
			}),
		).toBe('en');
	});

	it('resolveResumeLocale with useBrowser false ignores navigator language', () => {
		expect(
			resolveResumeLocale({
				locales: ['en', 'fr'],
				fromPath: null,
				fromStorage: null,
				fromBrowser: 'fr-FR',
				masterdataDefault: 'en',
				useBrowser: false,
			}),
		).toBe('en');
	});

	it('localeToSchemaLanguage maps known locale codes', () => {
		expect(localeToSchemaLanguage('en')).toBe('en-US');
		expect(localeToSchemaLanguage('fr')).toBe('fr-FR');
		expect(localeToSchemaLanguage('ko')).toBe('ko-KR');
		expect(localeToSchemaLanguage('de')).toBe('de-DE');
		expect(localeToSchemaLanguage('en-GB')).toBe('en-GB');
	});

	it('resolveResumeLocale returns en when locales list is empty', () => {
		expect(
			resolveResumeLocale({
				locales: [],
				fromPath: null,
				fromStorage: null,
			}),
		).toBe('en');
	});

	it('resolveResumeLocale matches browser language by base code', () => {
		expect(
			resolveResumeLocale({
				locales: ['en', 'fr'],
				fromPath: null,
				fromStorage: null,
				fromBrowser: 'FR-ca',
				masterdataDefault: 'en',
			}),
		).toBe('fr');
	});

	it('localeDisplayLabel falls back to the locale code', () => {
		expect(localeDisplayLabel('zz')).toBe('zz');
	});
});
