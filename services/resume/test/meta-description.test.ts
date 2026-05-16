import { describe, expect, it } from 'bun:test';
import { MAX_META_DESCRIPTION_LENGTH, truncateMetaDescription } from '@/util/seo';

describe('truncateMetaDescription', () => {
	it('should leave short descriptions unchanged', () => {
		const text = 'Short line.';
		expect(truncateMetaDescription(text)).toBe(text);
	});

	it('should truncate long text on a word boundary with an ellipsis', () => {
		const words = Array.from({ length: 80 }, (_, index) => `word${String(index)}`).join(' ');
		const out = truncateMetaDescription(words, MAX_META_DESCRIPTION_LENGTH);
		expect(out.length).toBeLessThanOrEqual(MAX_META_DESCRIPTION_LENGTH + 1);
		expect(out.endsWith('…')).toBe(true);
		expect(out).not.toContain('word79');
	});
});
