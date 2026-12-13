import { precompress, seo } from '@cjournois/vite-seo-ts';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { localeToSchemaLanguage } from './src/util/locale/schema-language.ts';
import { buildResumeHead, toPageHead } from './src/util/seo/resume-head.ts';
import { generateProfilePageStructuredData } from './src/util/seo/structured-data.ts';

const VIRTUAL_ID = 'virtual:resume-locales';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

function collectResumeLocales(root) {
	const dataDir = path.join(root, 'public/data');
	const locales = [];

	if (fs.existsSync(dataDir)) {
		for (const entry of fs.readdirSync(dataDir, { withFileTypes: true })) {
			if (!entry.isDirectory()) {
				continue;
			}

			const resumePath = path.join(dataDir, entry.name, 'resume.json');
			if (fs.existsSync(resumePath)) {
				locales.push(entry.name);
			}
		}
	}

	locales.sort();
	return locales;
}

function viewsDir(root, locale) {
	return path.join(root, 'public/data', locale, 'views');
}

export function collectResumeViews(root, locales) {
	const views = {};
	for (const locale of locales) {
		const dir = viewsDir(root, locale);
		const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((name) => name.endsWith('.json')) : [];
		views[locale] = files.sort().map((name) => {
			const { label } = readJson(path.join(dir, name));
			if (typeof label !== 'string' || label.length === 0) {
				throw new Error(`${path.join(dir, name)} has no label`);
			}
			return { id: name.slice(0, -'.json'.length), label };
		});
	}
	return views;
}

function readJson(file) {
	return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function hreflangDefaultLocale(root, locales) {
	const masterdataPath = path.join(root, 'public/data/masterdata.json');
	const fromMasterdata = fs.existsSync(masterdataPath) ? readJson(masterdataPath)?.default?.locale : undefined;
	return [fromMasterdata, 'en'].find((code) => locales.includes(code)) ?? locales[0];
}

export function resumeRoutes(root, origin) {
	const locales = collectResumeLocales(root);
	const defaultLocale = hreflangDefaultLocale(root, locales);
	const views = collectResumeViews(root, locales);

	return locales.flatMap((locale) => {
		const resume = readJson(path.join(root, 'public/data', locale, 'resume.json'));
		const route = (view, source, routePath = view ? `/${locale}/${view}` : `/${locale}`) => {
			const head = buildResumeHead(source, { origin, locale, locales, defaultLocale, view });
			const profile = generateProfilePageStructuredData(source, head.canonicalUrl, localeToSchemaLanguage(locale));
			return { path: routePath, head: toPageHead(head, [profile]), sitemap: routePath !== '/' };
		};

		return [
			...(locale === defaultLocale ? [route(null, resume, '/')] : []),
			route(null, resume),
			...views[locale].map(({ id }) => {
				const { about, summary } = readJson(path.join(viewsDir(root, locale), `${id}.json`));
				return route(id, { ...resume, about, summary });
			}),
		];
	});
}

function copyPublicStaticToDist(root) {
	return {
		name: 'copy-public-static-to-dist',

		closeBundle() {
			if (this.meta.watchMode) {
				return;
			}

			const distDir = path.join(root, 'dist');
			if (!fs.existsSync(distDir)) {
				return;
			}

			const publicRoot = path.join(root, 'public');
			const copyTree = (relativePath) => {
				const src = path.join(publicRoot, relativePath);
				const dest = path.join(distDir, relativePath);
				if (fs.existsSync(src)) {
					fs.cpSync(src, dest, { recursive: true });
				}
			};

			copyTree('data');
			copyTree('assets');

			const robotsSrc = path.join(publicRoot, 'robots.txt');
			const robotsDest = path.join(distDir, 'robots.txt');
			if (fs.existsSync(robotsSrc)) {
				fs.copyFileSync(robotsSrc, robotsDest);
			}
		},
	};
}

function resumeLocalesPlugin(root) {
	return {
		name: 'resume-locales',

		resolveId(id) {
			if (id === VIRTUAL_ID) {
				return RESOLVED_VIRTUAL_ID;
			}
			return undefined;
		},

		load(id) {
			if (id !== RESOLVED_VIRTUAL_ID) {
				return undefined;
			}

			const locales = collectResumeLocales(root);
			const views = collectResumeViews(root, locales);
			return `export const RESUME_LOCALES = ${JSON.stringify(locales)};\nexport const RESUME_VIEWS = ${JSON.stringify(views)};`;
		},
	};
}

export function resumeVitePlugins(options = {}) {
	const { siteUrl, root = projectRoot } = options;
	return [
		react(),
		copyPublicStaticToDist(root),
		resumeLocalesPlugin(root),
		...seo({
			siteUrl,
			ssrEntry: path.join(root, 'src/prerender.tsx'),
			routes: (origin) => resumeRoutes(root, origin),
		}),
		precompress(),
	];
}
