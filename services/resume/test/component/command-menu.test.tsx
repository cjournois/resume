import { afterEach, beforeAll, describe, expect, it, mock, vi } from 'bun:test';
import { CommandMenu } from '@/component/command-menu';
import type { ResumeUiCommandKeywords, ResumeUiCommandStrings } from '@/util/types';
import { installCommandPaletteDomStubs } from '../dom-stubs';
import { fireEvent, render, waitFor } from '../testing-library';

beforeAll(installCommandPaletteDomStubs);

const commandStrings: ResumeUiCommandStrings = {
	kbdPress: 'Press',
	kbdToOpen: 'to open the command menu',
	openMenuAria: 'Open command menu',
	searchPlaceholder: 'Search commands…',
	empty: 'No matching commands.',
	groupActions: 'Actions',
	groupLinks: 'Links',
	groupSettings: 'Settings',
	print: 'Print',
	theme: 'Theme: {value}',
	themeLight: 'light',
	themeDark: 'dark',
	language: 'Language: {value}',
	profile: 'Profile: {value}',
	profileFull: 'Full',
	personalWebsite: 'Personal Website',
	skillsShowDetails: 'Skills: Show details',
	skillsHideDetails: 'Skills: Hide details',
};

const commandKeywords: ResumeUiCommandKeywords = {
	print: ['print', 'pdf'],
	theme: ['theme'],
	language: ['language'],
	profile: ['profile'],
};

const locales = [
	{ code: 'en', label: 'English' },
	{ code: 'fr', label: 'Français' },
];

const views = [
	{ id: 'ai-architect', label: 'AI architect' },
	{ id: 'dsi', label: 'CIO / CTO' },
];

afterEach(() => {
	mock.restore();
	vi.restoreAllMocks();
	localStorage.clear();
	document.documentElement.classList.remove('dark');
	delete document.documentElement.dataset.cjTheme;
});

type MenuProps = Partial<Parameters<typeof CommandMenu>[0]>;

function renderMenu(props: MenuProps = {}) {
	return render(
		<CommandMenu
			closeDialogAria="Close"
			command={commandStrings}
			commandKeywords={commandKeywords}
			links={[]}
			{...props}
		/>,
	);
}

function openMenu(view: ReturnType<typeof renderMenu>) {
	fireEvent.click(view.getByRole('button', { name: 'Open command menu' }));
	return view.getByRole('dialog');
}

describe('CommandMenu', () => {
	it('should render the open menu button', () => {
		const { getByRole } = render(
			<CommandMenu closeDialogAria="Close" command={commandStrings} commandKeywords={commandKeywords} links={[]} />,
		);
		expect(getByRole('button', { name: 'Open command menu' })).not.toBeNull();
	});

	it('should render keyboard shortcut hint', () => {
		const { container } = render(
			<CommandMenu closeDialogAria="Close" command={commandStrings} commandKeywords={commandKeywords} links={[]} />,
		);
		expect(container.textContent).toContain('Press');
		expect(container.textContent).toContain('+J');
		expect(container.textContent).toContain('to open the command menu');
	});

	it('should toggle the dialog with Ctrl+J', () => {
		const view = renderMenu();

		fireEvent.keyDown(document, { key: 'j', ctrlKey: true });

		expect(view.getByRole('dialog')).not.toBeNull();
	});

	it('should ignore J pressed without a modifier', () => {
		const view = renderMenu();

		fireEvent.keyDown(document, { key: 'j' });

		expect(view.queryByRole('dialog')).toBeNull();
	});

	it('should close the dialog from its close button', () => {
		const view = renderMenu();
		openMenu(view);

		fireEvent.click(view.getByRole('button', { name: 'Close' }));

		expect(view.queryByRole('dialog')).toBeNull();
	});

	it('should print and close when Print is selected', () => {
		const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
		const view = renderMenu();
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Print' }));

		expect(print).toHaveBeenCalledTimes(1);
		expect(view.queryByRole('dialog')).toBeNull();
	});

	it('should open a link in a new tab when selected', () => {
		const open = vi.spyOn(window, 'open').mockImplementation(() => null);
		const view = renderMenu({ links: [{ url: 'https://github.com/jane', title: 'GitHub' }] });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'GitHub' }));

		expect(open).toHaveBeenCalledWith('https://github.com/jane', '_blank');
	});

	it('should omit the settings group when there are no settings or locales', () => {
		const view = renderMenu();

		const dialog = openMenu(view);

		expect(dialog.textContent).not.toContain('Settings');
	});

	it('should switch a light theme to dark and persist it', () => {
		localStorage.setItem('theme-mode', 'light');
		const view = renderMenu({ locales });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Theme: light' }));

		expect(document.documentElement.classList.contains('dark')).toBe(true);
		expect(document.documentElement.dataset.cjTheme).toBe('dark');
		expect(localStorage.getItem('theme-mode')).toBe('dark');
	});

	it('should switch a dark theme back to light', () => {
		localStorage.setItem('theme-mode', 'dark');
		const view = renderMenu({ locales });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Theme: dark' }));

		expect(document.documentElement.dataset.cjTheme).toBe('light');
	});

	it('should follow the system color scheme when the stored theme is system', () => {
		localStorage.setItem('theme-mode', 'system');
		vi.spyOn(window, 'matchMedia').mockImplementation(
			(query: string) =>
				({
					matches: true,
					media: query,
					addEventListener: vi.fn(),
					removeEventListener: vi.fn(),
				}) as unknown as MediaQueryList,
		);

		const view = renderMenu({ locales });
		openMenu(view);

		expect(document.documentElement.classList.contains('dark')).toBe(true);
		expect(view.getByRole('option', { name: 'Theme: dark' })).not.toBeNull();
	});

	it('should show one theme entry and one language entry instead of one per value', () => {
		const view = renderMenu({ currentLocale: 'en', locales });

		const dialog = openMenu(view);

		expect(view.getAllByRole('option').map((option) => option.textContent)).toEqual([
			'Print',
			'Theme: light',
			'Language: EN',
		]);
		expect(dialog.textContent).toContain('Settings');
	});

	it.each([
		['en', 'fr'],
		['fr', 'en'],
	])('should cycle the language from %p to %p and close', (currentLocale, next) => {
		const onSelectLocale = vi.fn();
		const view = renderMenu({ currentLocale, locales, onSelectLocale });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: `Language: ${currentLocale.toUpperCase()}` }));

		expect(onSelectLocale).toHaveBeenCalledWith(next);
		expect(view.queryByRole('dialog')).toBeNull();
	});

	it('should hide the language entry when there is a single locale', () => {
		const view = renderMenu({ currentLocale: 'en', locales: [locales[0]] });

		openMenu(view);

		expect(view.queryByRole('option', { name: /Language/ })).toBeNull();
	});

	it.each([
		[null, 'Full', 'ai-architect'],
		['ai-architect', 'AI architect', 'dsi'],
		['dsi', 'CIO / CTO', null],
	])('should cycle the profile from %p and label it with the current one', (currentView, label, next) => {
		const onSelectView = vi.fn();
		const view = renderMenu({ currentView, views, onSelectView });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: `Profile: ${label}` }));

		expect(onSelectView).toHaveBeenCalledWith(next);
	});

	it.each([
		['sombre', 'Theme: light'],
		['Français', 'Language: EN'],
		['fr', 'Language: EN'],
		['CIO', 'Profile: Full'],
		['full', 'Profile: Full'],
	])('should find the setting entry by searching for any of its values (%p)', (query, label) => {
		const view = renderMenu({
			command: { ...commandStrings, themeDark: 'sombre' },
			currentLocale: 'en',
			locales,
			views,
		});
		openMenu(view);

		fireEvent.change(view.getByRole('combobox'), { target: { value: query } });

		expect(view.getByRole('option', { name: label })).not.toBeNull();
	});

	it('should run a setting and close when it is selected', () => {
		const onSelect = vi.fn();
		const view = renderMenu({ settings: [{ title: 'Skills: Show details', onSelect }] });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Skills: Show details' }));

		expect(onSelect).toHaveBeenCalledTimes(1);
		expect(view.queryByRole('dialog')).toBeNull();
	});

	it('should focus the search input once the dialog opens', async () => {
		const view = renderMenu();

		openMenu(view);

		await waitFor(() => {
			expect(document.activeElement).toBe(view.getByRole('combobox'));
		});
	});

	it('should close the dialog when Escape is pressed', async () => {
		const view = renderMenu();
		openMenu(view);

		fireEvent.keyDown(view.getByRole('combobox'), { key: 'Escape' });

		await waitFor(() => {
			expect(view.queryByRole('dialog')).toBeNull();
		});
	});
});
