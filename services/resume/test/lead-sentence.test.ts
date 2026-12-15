import { describe, expect, it } from 'bun:test';
import { splitLeadSentence, splitSentences } from '@/util/format/lead-sentence';

describe('splitLeadSentence', () => {
	it.each([
		['One. Two. Three.', 'One.', ' Two. Three.'],
		['Single sentence.', 'Single sentence.', ''],
		['No full stop', 'No full stop', ''],
		['Node.js app. More text.', 'Node.js app.', ' More text.'],
		['Done! Then more.', 'Done!', ' Then more.'],
	])('should split %p', (text, lead, rest) => {
		expect(splitLeadSentence(text)).toEqual({ lead, rest });
	});
});

describe('splitSentences', () => {
	it.each([
		[' Two. Three.', ['Two.', 'Three.']],
		['Node.js app. More text', ['Node.js app.', 'More text']],
		['', []],
		['   ', []],
	])('should split %p into sentences', (text, sentences) => {
		expect(splitSentences(text)).toEqual(sentences);
	});
});
