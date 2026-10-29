import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import path from 'node:path';
import { type CliIo, run } from '../src/index.ts';
import { loadResume } from '../src/resume.ts';

function captureIo(): CliIo & { stdout: string[]; stderr: string[] } {
	const stdout: string[] = [];
	const stderr: string[] = [];
	return {
		stdout,
		stderr,
		out: (text) => stdout.push(text),
		err: (text) => stderr.push(text),
	};
}

describe('run', () => {
	it('should print every section of the en resume by default', async () => {
		const io = captureIo();

		const code = await run([], { io });

		expect(code).toBe(0);
		expect(io.stderr).toEqual([]);
		for (const heading of ['HEADLINE', 'ABOUT', 'EXPERIENCE', 'EDUCATION', 'SKILLS', 'PROJECTS']) {
			expect(io.stdout[0]).toContain(heading);
		}
	});

	it('should print only the requested section for the requested locale', async () => {
		const io = captureIo();
		const fr = await loadResume('fr');

		const code = await run(['--locale', 'fr', '--section', 'about'], { io });

		expect(code).toBe(0);
		expect(io.stdout).toHaveLength(1);
		expect(io.stdout[0]).toContain('ABOUT');
		expect(io.stdout[0]).toContain(fr.summary);
		expect(io.stdout[0]).not.toContain('HEADLINE');
	});

	it('should print the help text and skip loading when --help is passed', async () => {
		const io = captureIo();
		let loaded = false;

		const code = await run(['--help'], {
			io,
			load: (locale) => {
				loaded = true;
				return loadResume(locale);
			},
		});

		expect(code).toBe(0);
		expect(loaded).toBe(false);
		expect(io.stdout[0]).toContain('Usage: bun run format');
	});

	it.each([
		[['--locale', 'de'], '--locale must be en or fr (got "de")'],
		[['--section', 'awards'], '--section must be one of: all, headline'],
		[['--bogus'], "Unknown option '--bogus'"],
	])('should exit 1 with an error for bad args %p', async (argv, message) => {
		const io = captureIo();

		const code = await run(argv, { io });

		expect(code).toBe(1);
		expect(io.stdout).toEqual([]);
		expect(io.stderr).toHaveLength(1);
		expect(io.stderr[0]).toStartWith('Error: ');
		expect(io.stderr[0]).toContain(message);
	});

	it('should exit 1 with the loader error when the resume cannot be read', async () => {
		const io = captureIo();

		const code = await run(['--locale', 'fr'], {
			io,
			load: () => Promise.reject(new Error('Resume data not found at /nowhere')),
		});

		expect(code).toBe(1);
		expect(io.stderr).toEqual(['Error: Resume data not found at /nowhere']);
	});
});

describe('run with the default console io', () => {
	afterEach(() => {
		mock.restore();
	});

	it('should write output to console.log and errors to console.error', async () => {
		const log = spyOn(console, 'log').mockImplementation(() => undefined);
		const error = spyOn(console, 'error').mockImplementation(() => undefined);

		const ok = await run(['--help']);
		const bad = await run(['--section', 'nope']);

		expect([ok, bad]).toEqual([0, 1]);
		expect(log).toHaveBeenCalledTimes(1);
		expect(String(log.mock.calls[0]?.[0])).toContain('Usage: bun run format');
		expect(error).toHaveBeenCalledTimes(1);
		expect(String(error.mock.calls[0]?.[0])).toStartWith('Error: --section must be one of');
	});
});

describe('index.ts entry point', () => {
	const entry = path.join(import.meta.dirname, '..', 'src', 'index.ts');

	it('should write the section to stdout and exit 0 when run as a script', () => {
		const proc = Bun.spawnSync([process.execPath, entry, '--section', 'headline']);

		expect(proc.exitCode).toBe(0);
		expect(proc.stdout.toString()).toContain('HEADLINE');
	});

	it('should write the error to stderr and exit 1 when run with bad args', () => {
		const proc = Bun.spawnSync([process.execPath, entry, '--locale', 'xx']);

		expect(proc.exitCode).toBe(1);
		expect(proc.stderr.toString()).toContain('Error: --locale must be en or fr (got "xx")');
	});
});
