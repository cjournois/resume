import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
	getResumeLocales,
	isResumeView,
	parseResumePathname,
	pathnameFor,
	resolveResumeLocale,
} from '@/util/locale/locales';
import { RESUME_LOCALE_STORAGE_KEY, readLocalStorageString, writeLocalStorageString } from '@/util/prefs/resume-prefs';
import { getMasterdataDefaultLocale, loadResumeDataForLocale } from '@/util/resume';
import type { InitialResumeRoute } from '@/util/resume/initial-route';
import { applyResumeSeo } from '@/util/seo';
import type { ResumeData } from '@/util/types';

interface ResumeDataContextValue {
	readonly resumeData: ResumeData | null;
	readonly loadingError: string | null;
	readonly locale: string | null;
	readonly locales: readonly string[];
	readonly view: string | null;
	readonly setLocale: (locale: string) => void;
	readonly setView: (view: string | null) => void;
}

const ResumeDataContext = createContext<ResumeDataContextValue | null>(null);

function loadErrorMessage(error: unknown): string {
	return error instanceof Error ? error.message : 'Failed to load resume data.';
}

export const ResumeDataProvider = ({
	children,
	initial,
}: {
	readonly children: ReactNode;
	readonly initial?: InitialResumeRoute;
}) => {
	const [resumeData, setResumeData] = useState<ResumeData | null>(initial?.data ?? null);
	const [loadingError, setLoadingError] = useState<string | null>(null);
	const [locale, setLocaleState] = useState<string | null>(initial?.locale ?? null);
	const [view, setViewState] = useState<string | null>(initial?.view ?? null);
	const hreflangDefaultRef = useRef('en');
	const routeRef = useRef<{ locale: string | null; view: string | null }>({
		locale: initial?.locale ?? null,
		view: initial?.view ?? null,
	});

	const locales = useMemo(() => getResumeLocales(), []);

	const applyLocaleToDocument = useCallback(
		(nextLocale: string, nextView: string | null, data: ResumeData, hreflangDefaultLocale: string) => {
			document.documentElement.lang = nextLocale;
			applyResumeSeo(data, {
				locale: nextLocale,
				locales,
				defaultLocale: hreflangDefaultLocale,
				view: nextView,
			});
		},
		[locales],
	);

	const commitRoute = useCallback(
		(nextLocale: string, nextView: string | null, data: ResumeData, hreflangDefaultLocale: string) => {
			routeRef.current = { locale: nextLocale, view: nextView };
			setResumeData(data);
			setLocaleState(nextLocale);
			setViewState(nextView);
			applyLocaleToDocument(nextLocale, nextView, data, hreflangDefaultLocale);
			setLoadingError(null);
		},
		[applyLocaleToDocument],
	);

	const navigate = useCallback(
		(nextLocale: string, nextView: string | null) => {
			setLoadingError(null);
			setResumeData(null);
			writeLocalStorageString(RESUME_LOCALE_STORAGE_KEY, nextLocale);
			window.history.pushState(null, '', pathnameFor(nextLocale, nextView));

			loadResumeDataForLocale(nextLocale, nextView)
				.then((data) => {
					commitRoute(nextLocale, nextView, data, hreflangDefaultRef.current);
				})
				.catch((error: unknown) => {
					setLoadingError(loadErrorMessage(error));
				});
		},
		[commitRoute],
	);

	const setLocale = useCallback(
		(nextLocale: string) => {
			if (!locales.includes(nextLocale)) {
				return;
			}
			const currentView = routeRef.current.view;
			navigate(nextLocale, currentView && isResumeView(nextLocale, currentView) ? currentView : null);
		},
		[locales, navigate],
	);

	const setView = useCallback(
		(nextView: string | null) => {
			const currentLocale = routeRef.current.locale;
			if (!currentLocale || (nextView !== null && !isResumeView(currentLocale, nextView))) {
				return;
			}
			navigate(currentLocale, nextView);
		},
		[navigate],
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
				const fromPath = parseResumePathname(pathname, locales);

				const resolved =
					fromPath.view && fromPath.locale
						? fromPath.locale
						: resolveResumeLocale({
								locales,
								fromPath: fromPath.locale,
								fromStorage: readLocalStorageString(RESUME_LOCALE_STORAGE_KEY),
								fromBrowser: window.navigator.language || null,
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

				const expectedPath = pathnameFor(resolved, fromPath.view);
				if (pathname !== expectedPath) {
					window.history.replaceState(null, '', expectedPath);
				}

				writeLocalStorageString(RESUME_LOCALE_STORAGE_KEY, resolved);

				const data = await loadResumeDataForLocale(resolved, fromPath.view);
				if (generation !== loadGeneration) {
					return;
				}
				commitRoute(resolved, fromPath.view, data, hreflangDefault);
			} catch (error: unknown) {
				if (generation === loadGeneration) {
					setLoadingError(loadErrorMessage(error));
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
	}, [commitRoute, locales]);

	const value = useMemo<ResumeDataContextValue>(
		() => ({
			resumeData,
			loadingError,
			locale,
			locales,
			view,
			setLocale,
			setView,
		}),
		[resumeData, loadingError, locale, locales, view, setLocale, setView],
	);

	return <ResumeDataContext.Provider value={value}>{children}</ResumeDataContext.Provider>;
};

export function useResumeDataContext(): ResumeDataContextValue {
	const context = useContext(ResumeDataContext);
	if (!context) {
		throw new Error('useResumeDataContext must be used within ResumeDataProvider');
	}
	return context;
}
