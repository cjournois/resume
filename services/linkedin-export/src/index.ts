// LinkedIn has no self-serve API to write profile sections, so this formats for manual paste.

import { parseArgs } from 'node:util';
import { buildDesired } from './model.ts';
import { render, SECTIONS, type Section } from './render.ts';
import { type Locale, loadResume, type ResumeFile } from './resume.ts';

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

export interface CliIo {
	out: (text: string) => void;
	err: (text: string) => void;
}

export interface CliDeps {
	io?: CliIo;
	load?: (locale: Locale) => Promise<ResumeFile>;
}

const consoleIo: CliIo = {
	out: (text) => {
		console.log(text);
	},
	err: (text) => {
		console.error(text);
	},
};

/** Returns the process exit code; never throws. */
export async function run(
	argv: readonly string[],
	{ io = consoleIo, load = loadResume }: CliDeps = {},
): Promise<number> {
	try {
		const { values } = parseArgs({
			args: [...argv],
			options: {
				locale: { type: 'string', default: 'en' },
				section: { type: 'string', default: 'all' },
				help: { type: 'boolean', default: false },
			},
		});

		if (values.help) {
			io.out(HELP);
			return 0;
		}

		const locale = parseLocale(values.locale);
		const sections = parseSections(values.section);

		const resume = await load(locale);
		io.out(render(sections, buildDesired(resume, locale)));
		return 0;
	} catch (err) {
		io.err(`Error: ${(err as Error).message}`);
		return 1;
	}
}

if (import.meta.main) {
	process.exitCode = await run(process.argv.slice(2));
}
