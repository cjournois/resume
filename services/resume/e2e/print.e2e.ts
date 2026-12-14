import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { EN, FR, s, sectionTitles } from './fixtures/strings';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '../public/data');
const MIN_PRINT_PT = 8;
const PRINT_PAGES = 2;

interface Entry {
	readonly company?: string;
	readonly school?: string;
	readonly hidden?: boolean;
	readonly printHidden?: boolean;
}

function master(locale: string): { work: Entry[]; education: Entry[] } {
	return JSON.parse(readFileSync(join(DATA_DIR, locale, 'resume.json'), 'utf8'));
}

function viewIds(locale: string): string[] {
	return readdirSync(join(DATA_DIR, locale, 'views')).map((file) => file.replace(/\.json$/, ''));
}

interface PrintedPdf {
	readonly bytes: Buffer;
	readonly pages: number;
	readonly text: string;
	readonly pageLines: readonly string[][];
	readonly smallestPt: number;
}

const KEPT_WHOLE_SECTIONS = ['education-section', 'languages-section', 'skills-section', 'side-projects'];

function normalize(text: string): string {
	return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function pageOfLine(printed: PrintedPdf, line: string): number {
	return printed.pageLines.findIndex((lines) => lines.some((candidate) => normalize(candidate) === normalize(line)));
}

function pageOfTail(printed: PrintedPdf, tail: string): number {
	const compact = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
	return printed.pageLines.findIndex((lines) => compact(lines.join('')).includes(compact(tail)));
}

async function printPdf(page: Page, path: string): Promise<PrintedPdf> {
	await page.goto(path);
	await expect(page.locator('#work-experience')).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	await page.emulateMedia({ media: 'print' });
	const bytes = await page.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true });
	const pdf = await getDocument({ data: new Uint8Array(bytes) }).promise;
	let text = '';
	const pageLines: string[][] = [];
	let smallestPt = Number.POSITIVE_INFINITY;
	for (let number = 1; number <= pdf.numPages; number++) {
		const content = await (await pdf.getPage(number)).getTextContent();
		let pageText = '';
		for (const item of content.items) {
			if (!('str' in item)) {
				continue;
			}
			pageText += item.str + (item.hasEOL ? '\n' : '');
			if (item.str.trim()) {
				smallestPt = Math.min(smallestPt, Math.hypot(item.transform[0], item.transform[1]));
			}
		}
		text += pageText;
		pageLines.push(pageText.split('\n'));
	}
	return { bytes, pages: pdf.numPages, text, pageLines, smallestPt };
}

for (const [locale, browserLocale] of [
	[FR, 'fr-FR'],
	[EN, 'en-US'],
] as const) {
	test.describe(`printed ${locale} resume`, () => {
		test.use({ locale: browserLocale });

		for (const path of [`/${locale}`, ...viewIds(locale).map((id) => `/${locale}/${id}`)]) {
			test(`${path} prints two readable pages whose text layer matches the page`, async ({ page }) => {
				const printed = await printPdf(page, path);

				expect(printed.pages).toBe(PRINT_PAGES);
				expect(printed.bytes.includes('/Subtype /Type3')).toBe(false);
				expect(printed.smallestPt).toBeGreaterThanOrEqual(MIN_PRINT_PT);
				const lower = printed.text.toLowerCase();
				for (const title of sectionTitles(locale)) {
					expect(lower).toContain(title.toLowerCase());
				}
				const { work, education } = master(locale);
				for (const school of education.filter((entry) => !entry.hidden).map((entry) => entry.school)) {
					expect(printed.text).toContain(school);
				}
				for (const company of work.filter((e) => !e.hidden && !e.printHidden).map((e) => e.company)) {
					expect(printed.text).toContain(company);
				}
			});

			test(`${path} keeps every section but Experience on one page and names the company on every role`, async ({
				page,
			}) => {
				const printed = await printPdf(page, path);
				const sections = await page.evaluate((ids) => {
					return ids.map((id) => {
						const section = document.getElementById(id)?.closest('section');
						const lines = (section?.innerText ?? '').split('\n').filter((line) => line.trim().length >= 25);
						return { id, title: document.getElementById(id)?.textContent ?? '', tail: (lines.at(-1) ?? '').slice(-25) };
					});
				}, KEPT_WHOLE_SECTIONS);
				for (const section of sections) {
					expect(section.tail, section.id).not.toBe('');
					expect(pageOfTail(printed, section.tail), section.id).toBe(pageOfLine(printed, section.title));
				}
				const companies = await page
					.locator('[aria-labelledby="work-experience"] article h3 a')
					.evaluateAll((links) =>
						links.filter((link) => link.checkVisibility()).map((link) => link.textContent?.trim() ?? ''),
					);
				expect(companies.length).toBeGreaterThan(1);
				for (const company of new Set(companies)) {
					const printedCount = printed.text.split(company).length - 1;
					expect(printedCount, company).toBeGreaterThanOrEqual(companies.filter((name) => name === company).length);
				}
			});
		}
	});
}

test('no printed text is letter-spaced, since extractors split or merge words on tracked glyphs', async ({ page }) => {
	await page.goto('/en');
	await expect(page.locator('#work-experience')).toBeVisible();
	await page.emulateMedia({ media: 'print' });

	const tracked = await page.evaluate(() =>
		[...document.querySelectorAll('main *')]
			.filter((element) => element.checkVisibility() && element.textContent?.trim())
			.filter((element) => getComputedStyle(element).letterSpacing !== 'normal')
			.map((element) => `${element.tagName} ${element.textContent?.trim().slice(0, 30)}`),
	);
	expect(tracked).toEqual([]);
});

test('the printed resume keeps the headline and languages and drops pre-career jobs', async ({ page }) => {
	await page.goto('/en');
	await page.emulateMedia({ media: 'print' });

	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByText('AI & Solutions Architect').first()).toBeVisible();
	await expect(page.getByRole('list', { name: s(EN, 'languages.sectionTitle') })).toBeVisible();
	await expect(page.getByText('Versatile Employee', { exact: true })).toBeHidden();
	await expect(page.getByText('Technical Architect', { exact: true })).toBeVisible();
});
