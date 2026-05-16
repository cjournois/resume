import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import {
	getResumeLocales,
	localeToSchemaLanguage,
	parseLocaleFromPathname,
	pathnameForLocale,
	resolveResumeLocale,
} from '@/util/locale/locales';
import {
	readLocalStorageString,
	RESUME_LOCALE_STORAGE_KEY,
	writeLocalStorageString,
} from '@/util/prefs/resume-prefs';
import { getMasterdataDefaultLocale, loadResumeDataForLocale } from '@/util/resume';
import { applyResumeSeo } from '@/util/seo';
import type { ResumeData } from '@/util/types';

interface ResumeDataContextValue {
	readonly resumeData: ResumeData | null;
	readonly loadingError: string | null;
	readonly locale: string | null;
	readonly locales: readonly string[];
	readonly setLocale: (locale: string) => void;
}

const ResumeDataContext = createContext<ResumeDataContextValue | null>(null);

export const ResumeDataProvider = ({ children }: { readonly children: ReactNode }) => {
	const [resumeData, setResumeData] = useState<ResumeData | null>(null);
	const [loadingError, setLoadingError] = useState<string | null>(null);
	const [locale, setLocaleState] = useState<string | null>(null);
	const hreflangDefaultRef = useRef('en');

	const locales = useMemo(() => getResumeLocales(), []);

	const applyLocaleToDocument = useCallback(
		(nextLocale: string, data: ResumeData, hreflangDefaultLocale: string) => {
			document.documentElement.lang = nextLocale;
			applyResumeSeo(data, {
				schemaLanguage: localeToSchemaLanguage(nextLocale),
				locale: nextLocale,
				locales,
				defaultLocale: hreflangDefaultLocale,
			});
		},
		[locales],
	);

	const setLocale = useCallback(
		(nextLocale: string) => {
			if (!locales.includes(nextLocale)) {
				return;
			}
			setLoadingError(null);
			setResumeData(null);
			writeLocalStorageString(RESUME_LOCALE_STORAGE_KEY, nextLocale);
			window.history.pushState(null, '', pathnameForLocale(nextLocale));

			loadResumeDataForLocale(nextLocale)
				.then((data) => {
					setResumeData(data);
					setLocaleState(nextLocale);
					applyLocaleToDocument(nextLocale, data, hreflangDefaultRef.current);
					setLoadingError(null);
				})
				.catch((error: unknown) => {
					setLoadingError(error instanceof Error ? error.message : 'Failed to load resume data.');
				});
		},
		[applyLocaleToDocument, locales],
	);

	useEffect(() => {
		let loadGeneration = 0;

		const syncFromPath = async () => {
			const generation = ++loadGeneration;
			try {
				const masterdataDefault = await getMasterdataDefaultLocale();
				if (generation !== loadGeneration) {
					return;
				}

				const pathname = window.location.pathname;
				const fromPath = parseLocaleFromPathname(pathname, locales);

				const fromStorage = readLocalStorageString(RESUME_LOCALE_STORAGE_KEY);
				const fromBrowser = window.navigator.language || null;

				const resolved = resolveResumeLocale({
					locales,
					fromPath,
					fromStorage,
					fromBrowser,
					masterdataDefault,
				});

				const hreflangDefault = resolveResumeLocale({
					locales,
					fromPath: null,
					fromStorage: null,
					masterdataDefault,
					useBrowser: false,
				});
				hreflangDefaultRef.current = hreflangDefault;

				const expectedPath = pathnameForLocale(resolved);
				if (pathname !== expectedPath) {
					window.history.replaceState(null, '', expectedPath);
				}

				writeLocalStorageString(RESUME_LOCALE_STORAGE_KEY, resolved);

				const data = await loadResumeDataForLocale(resolved);
				if (generation !== loadGeneration) {
					return;
				}
				setResumeData(data);
				setLocaleState(resolved);
				applyLocaleToDocument(resolved, data, hreflangDefault);
				setLoadingError(null);
			} catch (error: unknown) {
				if (generation === loadGeneration) {
					setLoadingError(error instanceof Error ? error.message : 'Failed to load resume data.');
				}
			}
		};

		void syncFromPath();

		const onPopState = () => {
			void syncFromPath();
		};
		window.addEventListener('popstate', onPopState);

		return () => {
			loadGeneration += 1;
			window.removeEventListener('popstate', onPopState);
		};
	}, [applyLocaleToDocument, locales]);

	const value = useMemo<ResumeDataContextValue>(
		() => ({
			resumeData,
			loadingError,
			locale,
			locales,
			setLocale,
		}),
		[resumeData, loadingError, locale, locales, setLocale],
	);

	return (
		<ResumeDataContext.Provider value={value}>
			{children}
		</ResumeDataContext.Provider>
	);
};

export function useResumeDataContext(): ResumeDataContextValue {
	const context = useContext(ResumeDataContext);
	if (!context) {
		throw new Error('useResumeDataContext must be used within ResumeDataProvider');
	}
	return context;
}
