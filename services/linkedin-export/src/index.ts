/**
 * CLI: print resume {en,fr}/resume.json as paste-ready LinkedIn text blocks.
 *
 * LinkedIn has no self-serve API to write profile sections, so this does not sync —
 * it formats each field (headline, about, per-role experience, education, skills) for
 * manual paste. Output is plain stdout: pipe a single section to the clipboard, e.g.
 *   bun run format --locale en --section about | pbcopy
 */

import { parseArgs } from 'node:util';
import { buildDesired } from './model.ts';
import { render, SECTIONS, type Section } from './render.ts';
import { type Locale, loadResume } from './resume.ts';

const HELP = `linkedin-export — print resume data as paste-ready LinkedIn blocks

Usage: bun run format [options]

Options:
  --locale <en|fr>   Which resume file to read (default: en)
  --section <name>   all | ${SECTIONS.join(' | ')} (default: all)
  --help             Show this help

Tip: pipe one section straight to the clipboard —
  bun run format --locale en --section about | pbcopy`;

function parseLocale(value: string): Locale {
	if (value !== 'en' && value !== 'fr') {
		throw new Error(`--locale must be en or fr (got "${value}")`);
	}
	return value;
}

function parseSections(value: string): readonly Section[] {
	if (value === 'all') {
		return SECTIONS;
	}
	if ((SECTIONS as readonly string[]).includes(value)) {
		return [value as Section];
	}
	throw new Error(`--section must be one of: all, ${SECTIONS.join(', ')} (got "${value}")`);
}

async function main(): Promise<void> {
	const { values } = parseArgs({
		options: {
			locale: { type: 'string', default: 'en' },
			section: { type: 'string', default: 'all' },
			help: { type: 'boolean', default: false },
		},
	});

	if (values.help) {
		console.log(HELP);
		return;
	}

	const locale = parseLocale(values.locale);
	const sections = parseSections(values.section);

	const resume = await loadResume(locale);
	const desired = buildDesired(resume, locale);
	console.log(render(sections, desired));
}

main().catch((err: unknown) => {
	console.error(`Error: ${(err as Error).message}`);
	process.exit(1);
});
