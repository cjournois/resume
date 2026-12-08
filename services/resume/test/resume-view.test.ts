import { describe, expect, it } from 'bun:test';
import { applyResumeView, assertResumeViewPayload } from '@/util/resume';
import type { ResumeData, ResumeView } from '@/util/types';
import { mockResumeUi } from './mock-resume-ui';

function job(id: string): ResumeData['work'][number] {
	return {
		id,
		company: id,
		url: '',
		badges: [],
		title: 'Engineer',
		start: '2020',
		end: null,
		summary: '',
		achievements: [],
	};
}

const master: ResumeData = {
	name: 'Jane Doe',
	initials: 'JD',
	location: 'Paris',
	locationLink: '',
	about: 'Engineer',
	summary: 'Builds things.',
	avatarUrl: '',
	personalWebsiteUrl: 'https://cv.example.org/fr',
	contact: { email: '', tel: '', social: [] },
	education: [],
	work: [job('acme'), job('globex'), job('initech'), job('umbrella')],
	skills: [
		{ section: 'Languages', items: [{ name: 'TypeScript' }] },
		{ section: 'Cloud', items: [{ name: 'k3s' }] },
		{ section: 'AI', items: [{ name: 'RAG' }] },
	],
	sideProjects: [
		{ id: 'lib', title: 'Lib', skills: [], description: '' },
		{ id: 'app', title: 'App', skills: [], description: '' },
	],
	ui: mockResumeUi,
};

const view: ResumeView = { label: 'Architect', about: 'Architect', summary: 'Designs systems.' };

describe('applyResumeView', () => {
	it('should reword only the headline and summary, keeping every other master fact', () => {
		const result = applyResumeView(master, view, { locale: 'fr', id: 'architect' });

		expect(result).toEqual({
			...master,
			about: 'Architect',
			summary: 'Designs systems.',
			personalWebsiteUrl: 'https://cv.example.org/fr/architect',
			view: { id: 'architect', label: 'Architect' },
		});
	});

	it('should put the listed work first and keep the master order for the rest', () => {
		const result = applyResumeView(master, { ...view, workOrder: ['initech', 'globex'] }, { locale: 'fr', id: 'a' });

		expect(result.work.map(({ id }) => id)).toEqual(['initech', 'globex', 'acme', 'umbrella']);
	});

	it('should drop hidden work and side projects from the page', () => {
		const result = applyResumeView(master, { ...view, hide: ['globex', 'app'] }, { locale: 'fr', id: 'a' });

		expect(result.work.map(({ id }) => id)).toEqual(['acme', 'initech', 'umbrella']);
		expect(result.sideProjects.map(({ id }) => id)).toEqual(['lib']);
	});

	it('should move the listed skill sections first', () => {
		const result = applyResumeView(master, { ...view, skillSectionsFirst: ['AI', 'Cloud'] }, { locale: 'fr', id: 'a' });

		expect(result.skills.map(({ section }) => section)).toEqual(['AI', 'Cloud', 'Languages']);
	});

	it.each([
		['', ''],
		['not a url', 'not a url'],
	])('should keep a website %p it cannot rebase', (personalWebsiteUrl, expected) => {
		const result = applyResumeView({ ...master, personalWebsiteUrl }, view, { locale: 'fr', id: 'a' });

		expect(result.personalWebsiteUrl).toBe(expected);
	});

	it('should leave the master untouched', () => {
		const before = structuredClone({ ...master, ui: undefined });

		applyResumeView(master, { ...view, hide: ['acme'], workOrder: ['umbrella'] }, { locale: 'fr', id: 'a' });

		expect({ ...master, ui: undefined }).toEqual(before);
	});
});

describe('assertResumeViewPayload', () => {
	it('should accept a view that rewords and reorders master entries', () => {
		const raw = { ...view, workOrder: ['globex'], hide: ['app', 'acme'], skillSectionsFirst: ['AI'] };

		expect(assertResumeViewPayload(raw, master)).toEqual(raw);
	});

	it.each([
		['a non-object', null, 'View is not an object'],
		['a key that would add facts', { ...view, work: [] }, 'View has an unknown key "work"'],
		['a missing label', { about: 'a', summary: 's' }, 'View label must be a non-empty string'],
		['a blank summary', { ...view, summary: '  ' }, 'View summary must be a non-empty string'],
		['a workOrder that is not a string array', { ...view, workOrder: [1] }, 'View workOrder must be a string array'],
		['a workOrder naming a side project', { ...view, workOrder: ['lib'] }, 'View workOrder references "lib"'],
		['a hide id not in the master', { ...view, hide: ['ghost'] }, 'View hide references "ghost"'],
		[
			'an unknown skill section',
			{ ...view, skillSectionsFirst: ['Cooking'] },
			'View skillSectionsFirst references "Cooking"',
		],
	])('should reject %s', (_label, raw, message) => {
		expect(() => assertResumeViewPayload(raw, master)).toThrow(message);
	});
});
