import { afterEach, beforeEach, describe, expect, it, spyOn, vi } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ResumeDataProvider, useResumeDataContext } from '@/context/resume-data-context';
import { resetResumeDataLoadCaches } from '@/util/resume';
import { act, cleanup, render, waitFor } from '../testing-library';

const publicDir = path.join(import.meta.dirname, '../../public');

function servePublicData() {
	return vi.spyOn(globalThis, 'fetch').mockImplementation(((input: RequestInfo | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
		return Promise.resolve(Response.json(JSON.parse(readFileSync(path.join(publicDir, url), 'utf8'))));
	}) as typeof globalThis.fetch);
}

const LocaleProbe = ({ requestLocale }: { readonly requestLocale?: string }) => {
	const { locale, setLocale } = useResumeDataContext();
	return (
		<button
			type="button"
			onClick={() => {
				if (requestLocale) {
					setLocale(requestLocale);
				}
			}}
		>
			{locale ?? 'none'}
		</button>
	);
};

const RouteProbe = () => {
	const { locale, view, resumeData, setLocale, setView } = useResumeDataContext();
	return (
		<div>
			<output>{resumeData ? `${locale ?? 'none'}/${view ?? 'full'}` : 'loading'}</output>
			<button type="button" onClick={() => setView('architect')}>
				architect
			</button>
			<button type="button" onClick={() => setView('astronaut')}>
				astronaut
			</button>
			<button type="button" onClick={() => setView(null)}>
				full
			</button>
			<button type="button" onClick={() => setLocale('en')}>
				english
			</button>
		</div>
	);
};

function renderRoute(pathname: string) {
	window.history.replaceState(null, '', pathname);
	servePublicData();
	return render(
		<ResumeDataProvider>
			<RouteProbe />
		</ResumeDataProvider>,
	);
}

beforeEach(() => {
	resetResumeDataLoadCaches();
	localStorage.clear();
	window.history.replaceState(null, '', '/');
	document.documentElement.lang = '';
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe('useResumeDataContext', () => {
	it('should throw when used outside ResumeDataProvider', () => {
		spyOn(console, 'error').mockImplementation(() => {});

		expect(() => render(<LocaleProbe />)).toThrow('useResumeDataContext must be used within ResumeDataProvider');
	});
});

describe('ResumeDataProvider', () => {
	it('should ignore a request for a locale that has no data', async () => {
		servePublicData();
		const view = render(
			<ResumeDataProvider>
				<LocaleProbe requestLocale="de" />
			</ResumeDataProvider>,
		);
		const button = await view.findByRole('button', { name: 'en' });

		button.click();

		expect(window.location.pathname).toBe('/en');
		expect(view.getByRole('button', { name: 'en' })).not.toBeNull();
	});

	it('should not apply data that arrives after it unmounts', async () => {
		const fetchSpy = servePublicData();
		const view = render(
			<ResumeDataProvider>
				<LocaleProbe />
			</ResumeDataProvider>,
		);

		view.unmount();
		await waitFor(() => {
			expect(fetchSpy).toHaveBeenCalled();
		});
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(document.documentElement.lang).toBe('');
	});
});

describe('ResumeDataProvider routing', () => {
	it('should keep the view segment and let the path locale win over the stored one', async () => {
		localStorage.setItem('resume-locale', 'en');

		const view = renderRoute('/fr/architect');

		expect(await view.findByText('fr/architect')).not.toBeNull();
		expect(window.location.pathname).toBe('/fr/architect');
		expect(localStorage.getItem('resume-locale')).toBe('fr');
	});

	it('should keep the current view when the locale changes', async () => {
		const view = renderRoute('/fr/architect');
		await view.findByText('fr/architect');

		view.getByRole('button', { name: 'english' }).click();

		expect(await view.findByText('en/architect')).not.toBeNull();
		expect(window.location.pathname).toBe('/en/architect');
	});

	it('should open a view and return to the full resume', async () => {
		const view = renderRoute('/en');
		await view.findByText('en/full');

		view.getByRole('button', { name: 'architect' }).click();
		await view.findByText('en/architect');
		expect(window.location.pathname).toBe('/en/architect');

		view.getByRole('button', { name: 'full' }).click();
		expect(await view.findByText('en/full')).not.toBeNull();
		expect(window.location.pathname).toBe('/en');
	});

	it('should ignore an unknown view', async () => {
		const view = renderRoute('/en');
		await view.findByText('en/full');

		view.getByRole('button', { name: 'astronaut' }).click();

		expect(window.location.pathname).toBe('/en');
		expect(view.getByText('en/full')).not.toBeNull();
	});

	it('should ignore a view change before any locale is resolved', () => {
		const view = renderRoute('/en');

		view.getByRole('button', { name: 'architect' }).click();

		expect(window.location.pathname).toBe('/en');
	});

	it('should follow a popstate back to the full resume', async () => {
		const view = renderRoute('/fr/dsi');
		await view.findByText('fr/dsi');
		window.history.pushState(null, '', '/fr');

		act(() => {
			window.dispatchEvent(new window.PopStateEvent('popstate'));
		});

		expect(await view.findByText('fr/full')).not.toBeNull();
	});
});
