import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
	parseStoredThemeMode,
	readLocalStorageString,
	readStoredBoolean,
	resolveInitialThemeMode,
	SKILLS_DETAILS_STORAGE_KEY,
	THEME_STORAGE_KEY,
	writeLocalStorageString,
	writeStoredBoolean,
} from '@/util/prefs/resume-prefs';

// JSDOM Storage maps own-property writes to stored items, so a spy must sit on the prototype to intercept calls.
const storageProto = Object.getPrototypeOf(globalThis.localStorage) as Storage;

describe('readLocalStorageString / writeLocalStorageString', () => {
	afterEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('should round-trip a string value', () => {
		writeLocalStorageString('k', 'v');
		expect(readLocalStorageString('k')).toBe('v');
	});

	it('should return null when getItem throws', () => {
		localStorage.setItem('k', 'v');
		const getItem = vi.spyOn(storageProto, 'getItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		expect(readLocalStorageString('k')).toBeNull();
		expect(getItem).toHaveBeenCalledTimes(1);
	});

	it('should ignore setItem failures', () => {
		const setItem = vi.spyOn(storageProto, 'setItem').mockImplementation(() => {
			throw new Error('quota');
		});
		expect(() => {
			writeLocalStorageString('k', 'v');
		}).not.toThrow();
		expect(setItem).toHaveBeenCalledTimes(1);
	});
});

describe('parseStoredThemeMode', () => {
	it.each([
		['light', 'light'],
		['dark', 'dark'],
		['system', 'system'],
	] as const)('should parse %s as %s', (input, expected) => {
		expect(parseStoredThemeMode(input)).toBe(expected);
	});

	it('should return null for an unknown theme string', () => {
		expect(parseStoredThemeMode('invalid')).toBeNull();
	});

	it('should return null when the stored value is missing', () => {
		expect(parseStoredThemeMode(null)).toBeNull();
	});
});

describe('resolveInitialThemeMode', () => {
	const origMatchMedia = window.matchMedia;

	afterEach(() => {
		window.matchMedia = origMatchMedia;
	});

	it('should prefer a valid stored value', () => {
		expect(resolveInitialThemeMode({ storedPrimary: 'dark', defaultMode: 'light' })).toBe('dark');
	});

	it('should use prefers-color-scheme when storage is empty', () => {
		window.matchMedia = vi.fn().mockImplementation((q: string) => ({
			matches: q.includes('dark'),
			media: q,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			addListener: vi.fn(),
			removeListener: vi.fn(),
			dispatchEvent: vi.fn(),
		})) as unknown as typeof window.matchMedia;

		expect(resolveInitialThemeMode({ storedPrimary: null, defaultMode: 'system' })).toBe('dark');
	});

	it('should fall back to defaultMode when matchMedia throws', () => {
		window.matchMedia = vi.fn().mockImplementation(() => {
			throw new Error('no media');
		}) as unknown as typeof window.matchMedia;

		expect(resolveInitialThemeMode({ storedPrimary: null, defaultMode: 'system' })).toBe('system');
	});

	it('should choose light when prefers-color-scheme does not match dark', () => {
		window.matchMedia = vi.fn().mockImplementation(() => ({
			matches: false,
			media: '(prefers-color-scheme: dark)',
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			addListener: vi.fn(),
			removeListener: vi.fn(),
			dispatchEvent: vi.fn(),
		})) as unknown as typeof window.matchMedia;

		expect(resolveInitialThemeMode({ storedPrimary: null, defaultMode: 'system' })).toBe('light');
	});
});

describe('readStoredBoolean / writeStoredBoolean', () => {
	afterEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('should parse true, false, and unknown', () => {
		localStorage.setItem('a', 'true');
		localStorage.setItem('b', 'false');
		localStorage.setItem('c', 'maybe');
		expect(readStoredBoolean('a')).toBe(true);
		expect(readStoredBoolean('b')).toBe(false);
		expect(readStoredBoolean('c')).toBeNull();
	});

	it('should write booleans as strings', () => {
		writeStoredBoolean(SKILLS_DETAILS_STORAGE_KEY, true);
		expect(localStorage.getItem(SKILLS_DETAILS_STORAGE_KEY)).toBe('true');
		writeStoredBoolean(THEME_STORAGE_KEY, false);
		expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('false');
	});

	it('should return null when getItem throws', () => {
		localStorage.setItem('x', 'true');
		const getItem = vi.spyOn(storageProto, 'getItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		expect(readStoredBoolean('x')).toBeNull();
		expect(getItem).toHaveBeenCalledTimes(1);
	});
});
