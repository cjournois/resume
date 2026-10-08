import { afterEach, beforeEach, describe, expect, it, spyOn, vi } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ResumeDataProvider, useResumeDataContext } from '@/context/resume-data-context';
import { resetResumeDataLoadCaches } from '@/util/resume';
import { cleanup, render, waitFor } from '../testing-library';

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
		spyOn(console, 'error').mockImplementation(() => {
			/* React reports the render error; the assertion is on the throw. */
		});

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
