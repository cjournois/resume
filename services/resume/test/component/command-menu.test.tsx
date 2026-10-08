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
	themeLight: 'Theme: Light',
	themeDark: 'Theme: Dark',
	currentSuffix: ' (current)',
	languagePrefix: 'Language: ',
	personalWebsite: 'Personal Website',
	skillsShowDetails: 'Skills: Show details',
	skillsHideDetails: 'Skills: Hide details',
};

const commandKeywords: ResumeUiCommandKeywords = {
	print: ['print', 'pdf'],
	themeLight: ['theme', 'light'],
	themeDark: ['theme', 'dark'],
};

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

	it('should apply and persist the dark theme when selected', () => {
		const view = renderMenu({ locales: [{ code: 'en', label: 'English' }] });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Theme: Dark' }));

		expect(document.documentElement.classList.contains('dark')).toBe(true);
		expect(document.documentElement.dataset.cjTheme).toBe('dark');
		expect(localStorage.getItem('theme-mode')).toBe('dark');
	});

	it('should mark the stored theme as current', () => {
		localStorage.setItem('theme-mode', 'light');
		const view = renderMenu({ locales: [{ code: 'en', label: 'English' }] });

		openMenu(view);

		expect(view.getByRole('option', { name: 'Theme: Light (current)' })).not.toBeNull();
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

		renderMenu();

		expect(document.documentElement.classList.contains('dark')).toBe(true);
	});

	it('should request another locale and close when a language is selected', () => {
		const onSelectLocale = vi.fn();
		const view = renderMenu({
			currentLocale: 'en',
			locales: [
				{ code: 'en', label: 'English' },
				{ code: 'fr', label: 'Français' },
			],
			onSelectLocale,
		});
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Language: Français' }));

		expect(onSelectLocale).toHaveBeenCalledWith('fr');
		expect(view.queryByRole('dialog')).toBeNull();
	});

	it('should not request the locale that is already current', () => {
		const onSelectLocale = vi.fn();
		const view = renderMenu({ currentLocale: 'en', locales: [{ code: 'en', label: 'English' }], onSelectLocale });
		openMenu(view);

		fireEvent.click(view.getByRole('option', { name: 'Language: English (current)' }));

		expect(onSelectLocale).not.toHaveBeenCalled();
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
