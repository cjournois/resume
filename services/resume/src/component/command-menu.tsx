import { type CommandItem, CommandPalette, IconButton } from '@cjournois/ui-components';
import { KeyCommand } from 'iconoir-react';
import * as React from 'react';
import {
	readLocalStorageString,
	resolveInitialThemeMode,
	THEME_STORAGE_KEY,
	type UiThemeMode,
	writeLocalStorageString,
} from '@/util/prefs/resume-prefs';
import type { ResumeUiCommandKeywords, ResumeUiCommandStrings } from '@/util/types';

interface LocaleOption {
	readonly code: string;
	readonly label: string;
}

interface Props {
	readonly closeDialogAria: string;
	readonly command: ResumeUiCommandStrings;
	readonly commandKeywords: ResumeUiCommandKeywords;
	readonly links: { url: string; title: string }[];
	readonly settings?: { title: string; onSelect: () => void }[];
	readonly locales?: LocaleOption[];
	readonly currentLocale?: string;
	readonly onSelectLocale?: (locale: string) => void;
	readonly themeDefault?: UiThemeMode;
}

export const CommandMenu = ({
	closeDialogAria,
	command: commandStrings,
	commandKeywords,
	links,
	settings = [],
	locales = [],
	currentLocale,
	onSelectLocale,
	themeDefault = 'system',
}: Props) => {
	const [open, setOpen] = React.useState(false);
	const [isMac, setIsMac] = React.useState(false);
	const [themeMode, setThemeMode] = React.useState<UiThemeMode>('system');

	React.useEffect(() => {
		setIsMac(window.navigator.userAgent.includes('Mac'));

		const down = (e: KeyboardEvent) => {
			if (e.key === 'j' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setOpen((previous) => !previous);
			}
		};

		document.addEventListener('keydown', down);
		return () => {
			document.removeEventListener('keydown', down);
		};
	}, []);

	React.useEffect(() => {
		const nextMode = resolveInitialThemeMode({
			storedPrimary: readLocalStorageString(THEME_STORAGE_KEY),
			defaultMode: themeDefault,
		});
		setThemeMode(nextMode);
		writeLocalStorageString(THEME_STORAGE_KEY, nextMode);
	}, [themeDefault]);

	React.useEffect(() => {
		const media = window.matchMedia('(prefers-color-scheme: dark)');
		const apply = () => {
			const nextResolvedTheme = themeMode === 'system' ? (media.matches ? 'dark' : 'light') : themeMode;
			document.documentElement.classList.toggle('dark', nextResolvedTheme === 'dark');
			// The library reads `data-cj-theme`, not the `dark` class; both must move together.
			document.documentElement.dataset.cjTheme = nextResolvedTheme;
		};
		apply();
		media.addEventListener('change', apply);
		return () => {
			media.removeEventListener('change', apply);
		};
	}, [themeMode]);

	const applyThemeMode = React.useCallback((nextMode: UiThemeMode) => {
		writeLocalStorageString(THEME_STORAGE_KEY, nextMode);
		setThemeMode(nextMode);
	}, []);

	const items: CommandItem[] = [
		{
			id: 'print',
			label: commandStrings.print,
			group: commandStrings.groupActions,
			keywords: commandKeywords.print,
			onSelect: () => {
				window.print();
			},
		},
		...links.map(({ url, title }) => ({
			id: `link-${url}`,
			label: title,
			group: commandStrings.groupLinks,
			keywords: [url.replace(/^https?:\/\//, '')],
			onSelect: () => {
				window.open(url, '_blank');
			},
		})),
	];
	if (settings.length > 0 || locales.length > 0) {
		const group = commandStrings.groupSettings;
		for (const { mode, label, keywords } of [
			{ mode: 'light' as const, label: commandStrings.themeLight, keywords: commandKeywords.themeLight },
			{ mode: 'dark' as const, label: commandStrings.themeDark, keywords: commandKeywords.themeDark },
		]) {
			items.push({
				id: `theme-${mode}`,
				label: `${label}${themeMode === mode ? commandStrings.currentSuffix : ''}`,
				group,
				keywords: [...keywords, mode],
				onSelect: () => {
					applyThemeMode(mode);
				},
			});
		}
		for (const { code, label } of locales) {
			items.push({
				id: `lang-${code}`,
				label: `${commandStrings.languagePrefix}${label}${code === currentLocale ? commandStrings.currentSuffix : ''}`,
				group,
				keywords: ['language', 'locale', 'lang', code],
				onSelect: () => {
					if (onSelectLocale && code !== currentLocale) {
						onSelectLocale(code);
					}
				},
			});
		}
		for (const setting of settings) {
			items.push({
				id: `setting-${setting.title}`,
				label: setting.title,
				group,
				keywords: ['toggle', 'skill'],
				onSelect: setting.onSelect,
			});
		}
	}

	return (
		<>
			<p className="fixed bottom-0 left-0 right-0 hidden bg-linear-to-t from-[hsl(var(--background))] to-transparent p-1 pt-6 text-center text-sm text-muted-foreground xl:block print:hidden">
				{commandStrings.kbdPress}{' '}
				<kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
					<span className="text-xs">{isMac ? '⌘' : 'Ctrl'}</span>
					+J
				</kbd>{' '}
				{commandStrings.kbdToOpen}
			</p>

			<IconButton
				className="fixed bottom-4 right-4 rounded-full shadow-2xl xl:hidden print:hidden"
				icon={<KeyCommand className="my-6 size-6" />}
				label={commandStrings.openMenuAria}
				variant="secondary"
				onClick={() => {
					setOpen((previous) => !previous);
				}}
			/>

			<CommandPalette
				closeLabel={closeDialogAria}
				emptyLabel={commandStrings.empty}
				items={items}
				label={commandStrings.openMenuAria}
				open={open}
				placeholder={commandStrings.searchPlaceholder}
				onClose={() => {
					setOpen(false);
				}}
			/>
		</>
	);
};
