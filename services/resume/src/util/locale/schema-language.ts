const SCHEMA_LANGUAGE_BY_LOCALE: Record<string, string> = {
	en: 'en-US',
	fr: 'fr-FR',
	ko: 'ko-KR',
};

export function localeToSchemaLanguage(locale: string): string {
	if (SCHEMA_LANGUAGE_BY_LOCALE[locale]) {
		return SCHEMA_LANGUAGE_BY_LOCALE[locale];
	}
	if (locale.includes('-')) {
		return locale;
	}
	return `${locale}-${locale.toUpperCase()}`;
}
