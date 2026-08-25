import { IconButton } from '@cjournois/ui-components';
import { CommandIcon, X } from 'lucide-react';
import * as React from 'react';
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/component/ui/command';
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
	const searchInputRef = React.useRef<HTMLInputElement>(null);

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
			// The library reads `data-cj-theme`, not the `dark` class. Both must move together, or its
			// surfaces stay light while the app's text goes dark — and its `prefers-color-scheme`
			// fallback ignores `color-scheme`, so the attribute is the only signal that always wins.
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

	const closeMenu = React.useCallback(() => {
		setOpen(false);
	}, []);

	React.useEffect(() => {
		if (!open) {
			return undefined;
		}
		const id = window.requestAnimationFrame(() => {
			searchInputRef.current?.focus();
		});
		return () => {
			window.cancelAnimationFrame(id);
		};
	}, [open]);

	return (
		<>
			<p className="fixed bottom-0 left-0 right-0 hidden bg-gradient-to-t from-[hsl(var(--background))] to-transparent p-1 pt-6 text-center text-sm text-muted-foreground xl:block print:hidden">
				{commandStrings.kbdPress}{' '}
				<kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
					<span className="text-xs">{isMac ? '⌘' : 'Ctrl'}</span>
					+J
				</kbd>{' '}
				{commandStrings.kbdToOpen}
			</p>

			<IconButton
				className="fixed bottom-4 right-4 rounded-full shadow-2xl xl:hidden print:hidden"
				icon={<CommandIcon className="my-6 size-6" />}
				label={commandStrings.openMenuAria}
				variant="secondary"
				onClick={() => {
					setOpen((previous) => !previous);
				}}
			/>

			<CommandDialog label={commandStrings.openMenuAria} open={open} onOpenChange={setOpen}>
				<div className="flex items-center gap-2 px-3 pb-1 pt-3 sm:px-4 sm:pt-4">
					<CommandInput ref={searchInputRef} placeholder={commandStrings.searchPlaceholder} />
					<IconButton
						className="shrink-0"
						icon={<X className="size-4" />}
						label={closeDialogAria}
						size="sm"
						variant="ghost"
						onClick={closeMenu}
					/>
				</div>

				<CommandList>
					<CommandEmpty>{commandStrings.empty}</CommandEmpty>

					<CommandGroup heading={commandStrings.groupActions}>
						<CommandItem
							keywords={[...commandKeywords.print]}
							value="print"
							onSelect={() => {
								closeMenu();
								window.print();
							}}
						>
							{commandStrings.print}
						</CommandItem>
					</CommandGroup>

					<CommandGroup heading={commandStrings.groupLinks}>
						{links.map(({ url, title }) => (
							<CommandItem
								key={url}
								keywords={[title, url.replace(/^https?:\/\//, '')]}
								value={url}
								onSelect={() => {
									closeMenu();
									window.open(url, '_blank');
								}}
							>
								{title}
							</CommandItem>
						))}
					</CommandGroup>

					{settings.length > 0 || locales.length > 0 ? (
						<CommandGroup heading={commandStrings.groupSettings}>
							{[
								{ mode: 'light' as const, label: commandStrings.themeLight, keywords: commandKeywords.themeLight },
								{ mode: 'dark' as const, label: commandStrings.themeDark, keywords: commandKeywords.themeDark },
							].map(({ mode, label, keywords }) => (
								<CommandItem
									key={mode}
									keywords={[...keywords, mode]}
									value={`theme-${mode}`}
									onSelect={() => {
										applyThemeMode(mode);
										closeMenu();
									}}
								>
									{label}
									{themeMode === mode ? commandStrings.currentSuffix : ''}
								</CommandItem>
							))}
							{locales.map(({ code, label }) => (
								<CommandItem
									key={code}
									keywords={['language', 'locale', 'lang', code, label]}
									value={`lang-${code}`}
									onSelect={() => {
										if (onSelectLocale && code !== currentLocale) {
											onSelectLocale(code);
										}
										closeMenu();
									}}
								>
									{commandStrings.languagePrefix}
									{label}
									{code === currentLocale ? commandStrings.currentSuffix : ''}
								</CommandItem>
							))}
							{settings.map((setting) => (
								<CommandItem
									key={setting.title}
									keywords={[setting.title, 'toggle', 'skill']}
									value={setting.title}
									onSelect={() => {
										closeMenu();
										setting.onSelect();
									}}
								>
									{setting.title}
								</CommandItem>
							))}
						</CommandGroup>
					) : null}
				</CommandList>
			</CommandDialog>
		</>
	);
};
