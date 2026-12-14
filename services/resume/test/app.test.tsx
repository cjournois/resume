import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import App from '@/app';
import { resetResumeDataLoadCaches } from '@/util/resume';
import enUi from '../public/data/en/ui.json';
import enAiArchitect from '../public/data/en/views/ai-architect.json';
import frUi from '../public/data/fr/ui.json';
import frArchitect from '../public/data/fr/views/architect.json';
import { installCommandPaletteDomStubs } from './dom-stubs';
import { act, cleanup, fireEvent, render, waitFor } from './testing-library';

const publicDir = path.join(import.meta.dirname, '../public');

function servePublicData(failing: readonly string[] = []) {
	return vi.spyOn(globalThis, 'fetch').mockImplementation(((input: RequestInfo | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
		if (failing.some((fragment) => url.includes(fragment))) {
			return Promise.resolve(new Response(null, { status: 404 }));
		}
		return Promise.resolve(Response.json(JSON.parse(readFileSync(path.join(publicDir, url), 'utf8'))));
	}) as typeof globalThis.fetch);
}

async function renderLoadedApp() {
	const view = render(<App />);
	await view.findByRole('button', { name: enUi.command.openMenuAria });
	return view;
}

function openCommandMenu(view: ReturnType<typeof render>, openMenuAria = enUi.command.openMenuAria) {
	fireEvent.click(view.getByRole('button', { name: openMenuAria }));
}

beforeAll(installCommandPaletteDomStubs);

beforeEach(() => {
	resetResumeDataLoadCaches();
	localStorage.clear();
	window.history.replaceState(null, '', '/');
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe('App', () => {
	it('should show the loading message until the resume data arrives', async () => {
		servePublicData();

		const view = render(<App />);

		expect(view.getByText(enUi.page.loading)).not.toBeNull();
		await view.findByRole('button', { name: enUi.command.openMenuAria });
	});

	it('should render the resume and canonicalise the URL to the resolved locale', async () => {
		servePublicData();

		const view = await renderLoadedApp();

		expect(view.getByRole('region', { name: enUi.aria.resumeContent })).not.toBeNull();
		expect(window.location.pathname).toBe('/en');
		expect(document.documentElement.lang).toBe('en');
		expect(localStorage.getItem('resume-locale')).toBe('en');
	});

	it('should list every language with its level', async () => {
		servePublicData();

		const view = await renderLoadedApp();

		const list = view.getByRole('list', { name: enUi.languages.sectionTitle });
		expect(list.textContent).toContain('French · Native · C2');
		expect(list.textContent).toContain('English · Professional working proficiency · B2');
	});

	it('should prefer the stored locale over the browser language', async () => {
		localStorage.setItem('resume-locale', 'fr');
		servePublicData();

		const view = render(<App />);

		await view.findByRole('button', { name: frUi.command.openMenuAria });
		expect(window.location.pathname).toBe('/fr');
		expect(document.documentElement.lang).toBe('fr');
	});

	it.each([
		['en', enUi, 'Corentin Journois - Resume'],
		['fr', frUi, 'Corentin Journois - CV'],
	])('should name the %s printout after the full name and the locale label', async (locale, ui, printTitle) => {
		localStorage.setItem('resume-locale', locale);
		servePublicData();
		const view = render(<App />);
		await view.findByRole('button', { name: ui.command.openMenuAria });

		window.dispatchEvent(new window.Event('beforeprint'));
		expect(document.title).toBe(printTitle);
		window.dispatchEvent(new window.Event('afterprint'));
	});

	it('should render the about heading in French', async () => {
		localStorage.setItem('resume-locale', 'fr');
		servePublicData();

		const view = render(<App />);

		await view.findByRole('button', { name: frUi.command.openMenuAria });
		expect(view.getByRole('heading', { name: frUi.summary.sectionTitle })).not.toBeNull();
	});

	it('should show the load error when the resume data cannot be fetched', async () => {
		servePublicData(['/en/resume.json']);

		const view = render(<App />);

		const error = await view.findByText((text) => text.startsWith(enUi.page.loadError));
		expect(error.textContent).toContain('Failed to load resume data from /data/en/resume.json');
	});

	it('should switch to another locale from the command menu', async () => {
		servePublicData();
		const view = await renderLoadedApp();
		openCommandMenu(view);

		fireEvent.click(view.getByRole('option', { name: enUi.command.language.replace('{value}', 'EN') }));

		await view.findByRole('button', { name: frUi.command.openMenuAria });
		expect(window.location.pathname).toBe('/fr');
		expect(document.documentElement.lang).toBe('fr');
		expect(localStorage.getItem('resume-locale')).toBe('fr');
	});

	it('should show the load error when switching to a locale that fails to load', async () => {
		servePublicData(['/fr/resume.json']);
		const view = await renderLoadedApp();
		openCommandMenu(view);

		fireEvent.click(view.getByRole('option', { name: enUi.command.language.replace('{value}', 'EN') }));

		const error = await view.findByText((text) => text.startsWith(enUi.page.loadError));
		expect(error.textContent).toContain('/data/fr/resume.json');
	});

	it('should toggle skill details from the command menu and remember the choice', async () => {
		servePublicData();
		const view = await renderLoadedApp();
		openCommandMenu(view);

		fireEvent.click(view.getByRole('option', { name: enUi.command.skillsShowDetails }));
		openCommandMenu(view);

		expect(view.getByRole('option', { name: enUi.command.skillsHideDetails })).not.toBeNull();
		expect(localStorage.getItem('resume-skills-details')).toBe('true');
	});

	it('should restore the stored skill details preference', async () => {
		localStorage.setItem('resume-skills-details', 'true');
		servePublicData();
		const view = await renderLoadedApp();

		openCommandMenu(view);

		expect(view.getByRole('option', { name: enUi.command.skillsHideDetails })).not.toBeNull();
	});

	it('should open a view URL in its own locale even when another locale is stored', async () => {
		localStorage.setItem('resume-locale', 'en');
		window.history.replaceState(null, '', '/fr/architect');
		servePublicData();

		const view = render(<App />);

		await view.findByText(frArchitect.about);
		expect(window.location.pathname).toBe('/fr/architect');
		expect(document.documentElement.lang).toBe('fr');
		expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
	});

	it('should point the printed website link and the print title at the view', async () => {
		window.history.replaceState(null, '', '/fr/architect');
		servePublicData();
		const view = render(<App />);
		await view.findByText(frArchitect.about);

		window.dispatchEvent(new window.Event('beforeprint'));
		expect(document.title).toBe(`Corentin Journois - CV - ${frArchitect.label.replaceAll('/', '-')}`);
		window.dispatchEvent(new window.Event('afterprint'));
		expect(view.getByText('cjournois.com/fr/architect').getAttribute('href')).toBe(
			'https://cjournois.com/fr/architect',
		);
	});

	it('should cycle the profile from the command menu and keep it when the language changes', async () => {
		servePublicData();
		const view = await renderLoadedApp();
		openCommandMenu(view);

		fireEvent.click(
			view.getByRole('option', { name: enUi.command.profile.replace('{value}', enUi.command.profileFull) }),
		);
		expect(window.location.pathname).toBe('/en/ai-architect');
		await view.findByText(enAiArchitect.about);

		openCommandMenu(view);
		expect(
			view.getByRole('option', { name: enUi.command.profile.replace('{value}', enAiArchitect.label) }),
		).not.toBeNull();
		fireEvent.click(view.getByRole('option', { name: enUi.command.language.replace('{value}', 'EN') }));
		await view.findByRole('button', { name: frUi.command.openMenuAria });
		expect(window.location.pathname).toBe('/fr/ai-architect');
	});

	it('should return to the full resume after the last profile', async () => {
		window.history.replaceState(null, '', '/en/dsi');
		servePublicData();
		const view = await renderLoadedApp();
		openCommandMenu(view);

		fireEvent.click(view.getByRole('option', { name: enUi.command.profile.replace('{value}', 'CIO / CTO') }));

		await waitFor(() => {
			expect(window.location.pathname).toBe('/en');
		});
	});

	it('should drop an unknown view segment from the URL', async () => {
		window.history.replaceState(null, '', '/en/astronaut');
		servePublicData();

		await renderLoadedApp();

		expect(window.location.pathname).toBe('/en');
	});

	it('should follow browser history into a view', async () => {
		servePublicData();
		const view = await renderLoadedApp();
		window.history.pushState(null, '', '/fr/dsi');

		act(() => {
			window.dispatchEvent(new window.PopStateEvent('popstate'));
		});

		await view.findByRole('button', { name: frUi.command.openMenuAria });
		await waitFor(() => {
			expect(document.documentElement.lang).toBe('fr');
		});
		expect(window.location.pathname).toBe('/fr/dsi');
	});

	it('should resynchronise the locale on browser history navigation', async () => {
		servePublicData();
		const view = await renderLoadedApp();
		localStorage.setItem('resume-locale', 'fr');

		act(() => {
			window.dispatchEvent(new window.PopStateEvent('popstate'));
		});

		await view.findByRole('button', { name: frUi.command.openMenuAria });
		await waitFor(() => {
			expect(document.documentElement.lang).toBe('fr');
		});
	});
});
