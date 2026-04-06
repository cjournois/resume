export const MAX_META_DESCRIPTION_LENGTH = 158;

export function truncateMetaDescription(text: string, maxLen = MAX_META_DESCRIPTION_LENGTH): string {
	const t = text.trim();
	if (t.length <= maxLen) {
		return t;
	}

	const cut = t.slice(0, maxLen);
	const lastSpace = cut.lastIndexOf(' ');
	const end = lastSpace > 40 ? lastSpace : maxLen;
	return `${cut.slice(0, end).trimEnd()}…`;
}
