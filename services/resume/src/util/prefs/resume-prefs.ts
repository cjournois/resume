export type UiThemeMode = 'light' | 'dark' | 'system';

export const RESUME_LOCALE_STORAGE_KEY = 'resume-locale';
export const THEME_STORAGE_KEY = 'theme-mode';
export const SKILLS_DETAILS_STORAGE_KEY = 'resume-skills-details';

export function readLocalStorageString(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

export function writeLocalStorageString(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		void 0;
	}
}

export function parseStoredThemeMode(value: string | null): UiThemeMode | null {
	if (value === 'light' || value === 'dark' || value === 'system') {
		return value;
	}
	return null;
}

export function resolveInitialThemeMode(options: {
	readonly storedPrimary: string | null;
	readonly defaultMode: UiThemeMode;
}): UiThemeMode {
	const parsed = parseStoredThemeMode(options.storedPrimary);
	if (parsed) {
		return parsed;
	}
	try {
		if (typeof window !== 'undefined') {
			return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
		}
	} catch {
		void 0;
	}
	return options.defaultMode;
}

export function readStoredBoolean(key: string): boolean | null {
	try {
		const value = localStorage.getItem(key);
		if (value === 'true') {
			return true;
		}
		if (value === 'false') {
			return false;
		}
	} catch {
		void 0;
	}
	return null;
}

export function writeStoredBoolean(key: string, value: boolean): void {
	writeLocalStorageString(key, value ? 'true' : 'false');
}
