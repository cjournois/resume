import { describe, expect, it } from 'bun:test';
import {
	getResumeLocales,
	getResumeViews,
	isResumeView,
	localeDisplayLabel,
	localeToSchemaLanguage,
	parseResumePathname,
	pathnameFor,
	resolveResumeLocale,
	resumeDataUrl,
	resumeViewUrl,
	skillsCategoryMapUrl,
	uiStringsUrl,
} from '@/util/locale/locales';

describe('locales', () => {
	it('should expose build-time resume locales from the virtual module', () => {
		expect(getResumeLocales()).toEqual(['en', 'fr']);
	});

	it('should build stable data URLs for resume, skills map, and UI strings', () => {
		expect(resumeDataUrl('fr')).toBe('/data/fr/resume.json');
		expect(skillsCategoryMapUrl('en')).toBe('/data/en/skills-categories.json');
		expect(uiStringsUrl('fr')).toBe('/data/fr/ui.json');
	});

	it('should build /{locale} and /{locale}/{view} paths', () => {
		expect(pathnameFor('en')).toBe('/en');
		expect(pathnameFor('fr', null)).toBe('/fr');
		expect(pathnameFor('fr', 'architect')).toBe('/fr/architect');
	});

	it.each([
		['/en', { locale: 'en', view: null }],
		['/fr/', { locale: 'fr', view: null }],
		['/fr/architect', { locale: 'fr', view: 'architect' }],
		['/en/dsi/extra', { locale: 'en', view: 'dsi' }],
		['/fr/astronaut', { locale: 'fr', view: null }],
		['/architect', { locale: null, view: null }],
		['/', { locale: null, view: null }],
		['', { locale: null, view: null }],
		['/other/architect', { locale: null, view: null }],
	])('should parse %p into its locale and known view', (pathname, expected) => {
		expect(parseResumePathname(pathname, ['en', 'fr'])).toEqual(expected);
	});

	it('should list the views discovered for a locale and none for an unknown one', () => {
		expect(getResumeViews('fr').map(({ id }) => id)).toEqual(['ai-architect', 'architect', 'dsi']);
		expect(getResumeViews('de')).toEqual([]);
		expect(getResumeViews('toString')).toEqual([]);
		expect(isResumeView('en', 'architect')).toBe(true);
		expect(isResumeView('en', 'astronaut')).toBe(false);
	});

	it('should build the data URL of a view', () => {
		expect(resumeViewUrl('fr', 'dsi')).toBe('/data/fr/views/dsi.json');
	});

	it('should resolve locale using storage, browser, masterdata, path, then English fallback', () => {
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

	it('should ignore the browser language when useBrowser is false', () => {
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

	it('should map locale codes to BCP 47 schema languages', () => {
		expect(localeToSchemaLanguage('en')).toBe('en-US');
		expect(localeToSchemaLanguage('fr')).toBe('fr-FR');
		expect(localeToSchemaLanguage('ko')).toBe('ko-KR');
		expect(localeToSchemaLanguage('de')).toBe('de-DE');
		expect(localeToSchemaLanguage('en-GB')).toBe('en-GB');
		expect(localeToSchemaLanguage('xx')).toBe('xx-XX');
	});

	it('should fall back to en when the configured locales list is empty', () => {
		expect(
			resolveResumeLocale({
				locales: [],
				fromPath: null,
				fromStorage: null,
			}),
		).toBe('en');
	});

	it('should match browser languages by base locale code', () => {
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

	it('should map known locale codes to display labels', () => {
		expect(localeDisplayLabel('en')).toBe('English');
		expect(localeDisplayLabel('fr')).toBe('Français');
		expect(localeDisplayLabel('ko')).toBe('한국어');
	});

	it('should fall back to the raw locale code in localeDisplayLabel', () => {
		expect(localeDisplayLabel('zz')).toBe('zz');
	});

	it('should fall back to the first configured locale when English is not available', () => {
		expect(
			resolveResumeLocale({
				locales: ['de', 'fr'],
				fromPath: null,
				fromStorage: null,
				fromBrowser: null,
				masterdataDefault: null,
			}),
		).toBe('de');
	});
});
