import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildDesired } from '../src/model.ts';
import { render, SECTIONS } from '../src/render.ts';
import { loadResume } from '../src/resume.ts';

describe('loadResume', () => {
	it('should load and validate the en resume file', async () => {
		const resume = await loadResume('en');
		expect(resume.summary.length).toBeGreaterThan(0);
		expect(resume.work.length).toBeGreaterThan(0);
	});

	it('should load and validate the fr resume file', async () => {
		const resume = await loadResume('fr');
		expect(resume.about.length).toBeGreaterThan(0);
		expect(resume.education.length).toBeGreaterThan(0);
	});

	describe('with an invalid file', () => {
		const dir = mkdtempSync(path.join(tmpdir(), 'linkedin-export-'));
		afterAll(() => {
			rmSync(dir, { recursive: true, force: true });
		});

		it('should reject when the file does not exist', async () => {
			// Arrange
			const missing = path.join(dir, 'missing.json');

			// Act + Assert
			await expect(loadResume('en', missing)).rejects.toThrow(`Resume data not found at ${missing}`);
		});

		it('should reject when a required field is missing', async () => {
			// Arrange
			const file = path.join(dir, 'no-summary.json');
			writeFileSync(file, JSON.stringify({ about: 'x', work: [], education: [], skills: [], sideProjects: [] }));

			// Act + Assert
			await expect(loadResume('fr', file)).rejects.toThrow('Invalid resume data: fr/resume.json: missing "summary"');
		});
	});
});

describe('buildDesired', () => {
	it('should map summary to About and about to Headline', async () => {
		const resume = await loadResume('en');
		const desired = buildDesired(resume, 'en');
		expect(desired.about).toBe(resume.summary);
		expect(desired.headline).toBe(resume.about);
	});

	it('should produce one experience entry per work role', async () => {
		const resume = await loadResume('en');
		const desired = buildDesired(resume, 'en');
		expect(desired.experience.length).toBe(resume.work.length);
	});

	it('should fold achievements into the role description as bullets', async () => {
		const resume = await loadResume('en');
		const role = resume.work[0];
		const work = [
			{ ...role, description: 'Ran ops.', achievements: ['Cut costs', 'Shipped X'] },
			{ ...role, description: 'Ran ops.', achievements: [] },
		];

		const desired = buildDesired({ ...resume, work }, 'en');

		expect(desired.experience.map((e) => e.description)).toEqual(['Ran ops.\n\n• Cut costs\n• Shipped X', 'Ran ops.']);
	});

	it('should dedupe skills across top-level and per-role lists', async () => {
		const resume = await loadResume('en');
		const desired = buildDesired(resume, 'en');
		expect(new Set(desired.skills).size).toBe(desired.skills.length);
	});

	it('should map visible sideProjects to projects and drop hidden ones', async () => {
		const resume = await loadResume('en');
		const desired = buildDesired(resume, 'en');
		const visible = resume.sideProjects.filter((p) => !p.hidden);
		expect(desired.projects.length).toBe(visible.length);
		expect(desired.projects.map((p) => p.name)).toEqual(visible.map((p) => p.title));
	});
});

describe('render', () => {
	it('should include the headline value under its section header', async () => {
		const desired = buildDesired(await loadResume('en'), 'en');
		const out = render(['headline'], desired);
		expect(out).toContain('HEADLINE');
		expect(out).toContain(desired.headline);
	});

	it('should render every section when given all of them', async () => {
		const desired = buildDesired(await loadResume('en'), 'en');
		const out = render(SECTIONS, desired);
		for (const heading of ['HEADLINE', 'ABOUT', 'EXPERIENCE', 'EDUCATION', 'SKILLS', 'PROJECTS']) {
			expect(out).toContain(heading);
		}
	});
});
