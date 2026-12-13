import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from '@/app';
import { getResumeLocales, resolveResumeLocale } from '@/util/locale/locales';
import { getMasterdataDefaultLocale } from '@/util/resume';
import { loadInitialRoute } from '@/util/resume/initial-route';

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));

export async function readPublicFile(url: string): Promise<Response> {
	try {
		return new Response(await readFile(path.join(PUBLIC_DIR, url)));
	} catch {
		return new Response(null, { status: 404 });
	}
}

async function defaultLocalePath(): Promise<string> {
	const masterdataDefault = await getMasterdataDefaultLocale(readPublicFile);
	const locale = resolveResumeLocale({
		locales: getResumeLocales(),
		fromPath: null,
		fromStorage: null,
		masterdataDefault,
		useBrowser: false,
	});
	return `/${locale}`;
}

export async function render(pathname: string): Promise<string> {
	const route = pathname === '/' ? await defaultLocalePath() : pathname;
	const initial = await loadInitialRoute(route, readPublicFile);
	if (!initial) {
		throw new Error(`${pathname} is not a resume route`);
	}
	return renderToString(
		<StrictMode>
			<App initial={initial} />
		</StrictMode>,
	);
}
