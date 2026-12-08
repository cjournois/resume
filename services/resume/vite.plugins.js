import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { gzipSync } from 'zlib';
import { buildResumeHead, resumeHeadToHtml } from './src/util/seo/resume-head.ts';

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

function escapeXml(text) {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function siteOrigin(siteUrl) {
	return new URL(siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).origin;
}

function buildSitemapXml(siteUrl, locales) {
	const origin = siteOrigin(siteUrl);
	const lines = locales.map((loc) => {
		const page = `${origin}/${loc}`;
		return `  <url><loc>${escapeXml(page)}</loc></url>`;
	});

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines.join('\n')}
</urlset>
`;
}

function buildRobotsTxt(siteUrl) {
	const sitemapUrl = `${siteOrigin(siteUrl)}/sitemap.xml`;
	return `User-agent: *
Allow: /

Sitemap: ${sitemapUrl}
`;
}

const MANAGED_HEAD_LINE =
	/^[ \t]*<(?:title>.*<\/title>|meta name="(?:description|author|twitter:(?:title|description|image))"[^>]*>|meta property="og:(?:title|description|url|locale|locale:alternate|image|image:alt)"[^>]*>|link rel="(?:canonical|alternate)"[^>]*>)\r?\n/gm;

function readJson(file) {
	return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function hreflangDefaultLocale(root, locales) {
	const masterdataPath = path.join(root, 'public/data/masterdata.json');
	const fromMasterdata = fs.existsSync(masterdataPath) ? readJson(masterdataPath)?.default?.locale : undefined;
	return [fromMasterdata, 'en'].find((code) => locales.includes(code)) ?? locales[0];
}

const ROBOTS_LINE = /^[ \t]*<meta name="robots"[^>]*>\r?\n/m;

function renderLocaleIndexHtml(template, head) {
	const viewport = /^[ \t]*<meta name="viewport"[^>]*>\r?\n/m;
	if (!viewport.test(template)) {
		throw new Error('index.html has no viewport meta to anchor the locale head after');
	}

	return (head.noindex ? template.replace(ROBOTS_LINE, '') : template)
		.replace(MANAGED_HEAD_LINE, '')
		.replace(/<html lang="[^"]*">/, `<html lang="${head.lang}">`)
		.replace(viewport, (line) => `${line}${resumeHeadToHtml(head)}\n`);
}

function writeLocaleIndexHtml(root, distDir, siteUrl, locales) {
	const templatePath = path.join(distDir, 'index.html');
	if (!fs.existsSync(templatePath)) {
		return;
	}

	const template = fs.readFileSync(templatePath, 'utf8');
	const origin = siteOrigin(siteUrl);
	const defaultLocale = hreflangDefaultLocale(root, locales);
	const views = collectResumeViews(root, locales);

	for (const locale of locales) {
		const resume = readJson(path.join(root, 'public/data', locale, 'resume.json'));
		const head = buildResumeHead(resume, { origin, locale, locales, defaultLocale });
		fs.mkdirSync(path.join(distDir, locale), { recursive: true });
		fs.writeFileSync(path.join(distDir, locale, 'index.html'), renderLocaleIndexHtml(template, head), 'utf8');

		for (const { id } of views[locale]) {
			const { about, summary } = readJson(path.join(viewsDir(root, locale), `${id}.json`));
			const viewHead = buildResumeHead(
				{ ...resume, about, summary },
				{ origin, locale, locales, defaultLocale, view: id },
			);
			fs.mkdirSync(path.join(distDir, locale, id), { recursive: true });
			fs.writeFileSync(path.join(distDir, locale, id, 'index.html'), renderLocaleIndexHtml(template, viewHead), 'utf8');
		}
	}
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

function resumeLocalesPlugin(siteUrl, root) {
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

		closeBundle() {
			const trimmed = siteUrl?.trim();
			if (!trimmed || this.meta.watchMode) {
				return;
			}

			const distDir = path.join(root, 'dist');
			if (!fs.existsSync(distDir)) {
				return;
			}

			const locales = collectResumeLocales(root);
			if (locales.length === 0) {
				return;
			}

			fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(trimmed, locales), 'utf8');
			fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(trimmed), 'utf8');
			writeLocaleIndexHtml(root, distDir, trimmed, locales);
		},
	};
}

const PRECOMPRESSED_EXTENSIONS = new Set(['.html', '.js', '.css', '.json', '.svg', '.xml', '.txt']);

function precompressDist(root) {
	return {
		name: 'precompress-dist',

		closeBundle: {
			order: 'post',
			sequential: true,
			handler() {
				if (this.meta.watchMode) {
					return;
				}

				const distDir = path.join(root, 'dist');
				if (!fs.existsSync(distDir)) {
					return;
				}

				for (const entry of fs.readdirSync(distDir, { recursive: true, withFileTypes: true })) {
					if (!entry.isFile() || !PRECOMPRESSED_EXTENSIONS.has(path.extname(entry.name))) {
						continue;
					}

					const file = path.join(entry.parentPath, entry.name);
					const body = fs.readFileSync(file);
					const gzipped = gzipSync(body, { level: 9 });
					if (gzipped.length < body.length) {
						fs.writeFileSync(`${file}.gz`, gzipped);
					}
				}
			},
		},
	};
}

export function resumeVitePlugins(options = {}) {
	const { siteUrl, root = projectRoot } = options;
	return [react(), copyPublicStaticToDist(root), resumeLocalesPlugin(siteUrl, root), precompressDist(root)];
}
