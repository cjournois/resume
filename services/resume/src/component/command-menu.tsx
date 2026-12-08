import { type CommandItem, CommandPalette, IconButton } from '@cjournois/ui-components-ts';
import { KeyCommand } from 'iconoir-react';
import * as React from 'react';
import {
	readLocalStorageString,
	resolveInitialThemeMode,
	THEME_STORAGE_KEY,
	type UiThemeMode,
	writeLocalStorageString,
} from '@/util/prefs/resume-prefs';
import type { ResumeUiCommandKeywords, ResumeUiCommandStrings, ResumeViewOption } from '@/util/types';

interface LocaleOption {
	readonly code: string;
	readonly label: string;
}

type ResolvedTheme = 'light' | 'dark';

function withValue(template: string, value: string): string {
	return template.replace('{value}', value);
}

function nextInCycle<T>(values: readonly T[], current: T): T {
	return values[(values.indexOf(current) + 1) % values.length];
}

interface SettingsItemsInput {
	readonly strings: ResumeUiCommandStrings;
	readonly keywords: ResumeUiCommandKeywords;
	readonly resolvedTheme: ResolvedTheme;
	readonly onSelectTheme: (mode: ResolvedTheme) => void;
	readonly locales: readonly LocaleOption[];
	readonly currentLocale?: string;
	readonly onSelectLocale?: (locale: string) => void;
	readonly views: readonly ResumeViewOption[];
	readonly currentView: string | null;
	readonly onSelectView?: (view: string | null) => void;
	readonly settings: readonly { title: string; onSelect: () => void }[];
}

function themeItem({ strings, keywords, resolvedTheme, onSelectTheme }: SettingsItemsInput): CommandItem {
	const label = { light: strings.themeLight, dark: strings.themeDark };
	return {
		id: 'theme',
		label: withValue(strings.theme, label[resolvedTheme]),
		group: strings.groupSettings,
		keywords: [...keywords.theme, label.light, label.dark],
		onSelect: () => {
			onSelectTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
		},
	};
}

function languageItem({ strings, keywords, locales, currentLocale, onSelectLocale }: SettingsItemsInput): CommandItem {
	const codes = locales.map(({ code }) => code);
	const current = currentLocale && codes.includes(currentLocale) ? currentLocale : codes[0];
	return {
		id: 'language',
		label: withValue(strings.language, current.toUpperCase()),
		group: strings.groupSettings,
		keywords: [...keywords.language, ...locales.flatMap(({ code, label }) => [code, label])],
		onSelect: () => {
			const next = nextInCycle(codes, current);
			if (onSelectLocale && next !== current) {
				onSelectLocale(next);
			}
		},
	};
}

function profileItem({ strings, keywords, views, currentView, onSelectView }: SettingsItemsInput): CommandItem {
	const ids = [null, ...views.map(({ id }) => id)];
	const current = ids.includes(currentView) ? currentView : null;
	const currentLabel = views.find(({ id }) => id === current)?.label ?? strings.profileFull;
	return {
		id: 'profile',
		label: withValue(strings.profile, currentLabel),
		group: strings.groupSettings,
		keywords: [...keywords.profile, strings.profileFull, ...views.flatMap(({ id, label }) => [id, label])],
		onSelect: () => {
			onSelectView?.(nextInCycle(ids, current));
		},
	};
}

function settingsItems(input: SettingsItemsInput): CommandItem[] {
	const { locales, views, settings, strings } = input;
	if (settings.length === 0 && locales.length === 0 && views.length === 0) {
		return [];
	}
	return [
		themeItem(input),
		...(locales.length > 1 ? [languageItem(input)] : []),
		...(views.length > 0 ? [profileItem(input)] : []),
		...settings.map((setting) => ({
			id: `setting-${setting.title}`,
			label: setting.title,
			group: strings.groupSettings,
			keywords: ['toggle', 'skill'],
			onSelect: setting.onSelect,
		})),
	];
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
	readonly views?: readonly ResumeViewOption[];
	readonly currentView?: string | null;
	readonly onSelectView?: (view: string | null) => void;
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
	views = [],
	currentView = null,
	onSelectView,
	themeDefault = 'system',
}: Props) => {
	const [open, setOpen] = React.useState(false);
	const [isMac, setIsMac] = React.useState(false);
	const [themeMode, setThemeMode] = React.useState<UiThemeMode>('system');
	const [resolvedTheme, setResolvedTheme] = React.useState<ResolvedTheme>('light');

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
			document.documentElement.dataset.cjTheme = nextResolvedTheme;
			setResolvedTheme(nextResolvedTheme);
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
		...settingsItems({
			strings: commandStrings,
			keywords: commandKeywords,
			resolvedTheme,
			onSelectTheme: applyThemeMode,
			locales,
			currentLocale,
			onSelectLocale,
			views,
			currentView,
			onSelectView,
			settings,
		}),
	];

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
