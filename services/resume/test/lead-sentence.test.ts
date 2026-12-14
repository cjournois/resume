import { describe, expect, it } from 'bun:test';
import { splitLeadSentence } from '@/util/format/lead-sentence';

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
