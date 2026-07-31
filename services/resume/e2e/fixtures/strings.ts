/**
 * Read the shipped ui.json rather than hardcoding copy: these strings are the resume's content, and
 * a spec that duplicates them fails on every wording tweak while proving nothing about rendering.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../public/data');

const cache = new Map<string, Record<string, unknown>>();

function load(locale: string): Record<string, unknown> {
	const hit = cache.get(locale);
	if (hit) {
		return hit;
	}
	const parsed = JSON.parse(readFileSync(join(DATA_DIR, locale, 'ui.json'), 'utf8')) as Record<string, unknown>;
	cache.set(locale, parsed);
	return parsed;
}

/**
 * Dotted lookup that throws on a missing key. Load-bearing: Playwright reads `{ name: undefined }` as
 * "no name filter", so a typo or a deleted string would silently widen the locator to match anything
 * and the spec would pass against a page that renders none of what it claims to check.
 */
export function s(locale: string, path: string): string {
	let node: unknown = load(locale);
	for (const key of path.split('.')) {
		if (typeof node !== 'object' || node === null || !(key in node)) {
			throw new Error(`ui.json (${locale}) has no string at "${path}"`);
		}
		node = (node as Record<string, unknown>)[key];
	}
	if (typeof node !== 'string') {
		throw new Error(`ui.json (${locale}) value at "${path}" is ${typeof node}, not a string`);
	}
	return node;
}

export function sectionTitles(locale: string): string[] {
	return [
		s(locale, 'work.sectionTitle'),
		s(locale, 'education.sectionTitle'),
		s(locale, 'skills.sectionTitle'),
		s(locale, 'sideProjects.sectionTitle'),
	];
}

export const EN = 'en';
export const FR = 'fr';
