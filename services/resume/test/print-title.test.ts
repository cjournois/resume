import { afterEach, describe, expect, it } from 'bun:test';
import { installPrintTitle, shortName } from '@/util/print/print-title';

describe('shortName', () => {
	it.each([
		['Corentin Journois', 'C. Journois'],
		['Jean Pierre Martin', 'J. Martin'],
		['  Ada   Lovelace ', 'A. Lovelace'],
		['Prince', 'Prince'],
	])('should shorten %p to %p', (name, expected) => {
		expect(shortName(name)).toBe(expected);
	});
});

describe('installPrintTitle', () => {
	let uninstall: (() => void) | undefined;

	afterEach(() => {
		uninstall?.();
		document.title = '';
	});

	it('should swap the title while printing and restore it afterwards', () => {
		document.title = 'Jane Doe | Engineer';
		uninstall = installPrintTitle('J. Doe - Resume');

		window.dispatchEvent(new window.Event('beforeprint'));
		expect(document.title).toBe('J. Doe - Resume');

		window.dispatchEvent(new window.Event('afterprint'));
		expect(document.title).toBe('Jane Doe | Engineer');
	});

	it('should stop reacting once removed', () => {
		document.title = 'Jane Doe | Engineer';
		installPrintTitle('J. Doe - Resume')();

		window.dispatchEvent(new window.Event('beforeprint'));
		expect(document.title).toBe('Jane Doe | Engineer');
	});
});
