import { afterEach, beforeAll, describe, expect, it, mock } from 'bun:test';
import { render } from '../testing-library.js';
import { CommandMenu } from '@/component/command-menu';
import type { ResumeUiCommandKeywords, ResumeUiCommandStrings } from '@/util/types';

beforeAll(() => {
	if (typeof globalThis.ResizeObserver === 'undefined') {
		globalThis.ResizeObserver = class {
			// eslint-disable-next-line class-methods-use-this
			observe() { /* stub */ }
			// eslint-disable-next-line class-methods-use-this
			unobserve() { /* stub */ }
			// eslint-disable-next-line class-methods-use-this
			disconnect() { /* stub */ }
		} as unknown as typeof ResizeObserver;
	}
	if (typeof window.matchMedia === 'undefined') {
		Object.defineProperty(window, 'matchMedia', {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addListener: () => { /* stub */ },
				removeListener: () => { /* stub */ },
				addEventListener: () => { /* stub */ },
				removeEventListener: () => { /* stub */ },
				dispatchEvent: () => false,
			}),
		});
	}
});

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
});

describe('CommandMenu', () => {
	it('should render the open menu button', () => {
		const { getByRole } = render(
			<CommandMenu
				closeDialogAria="Close"
				command={commandStrings}
				commandKeywords={commandKeywords}
				links={[]}
			/>,
		);
		expect(getByRole('button', { name: 'Open command menu' })).not.toBeNull();
	});

	it('should render keyboard shortcut hint', () => {
		const { container } = render(
			<CommandMenu
				closeDialogAria="Close"
				command={commandStrings}
				commandKeywords={commandKeywords}
				links={[]}
			/>,
		);
		expect(container.textContent).toContain('Press');
		expect(container.textContent).toContain('+J');
		expect(container.textContent).toContain('to open the command menu');
	});
});
