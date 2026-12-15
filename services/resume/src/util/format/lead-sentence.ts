const SENTENCE_END = /[.!?](?=\s)/;

export function splitLeadSentence(text: string): { lead: string; rest: string } {
	const end = SENTENCE_END.exec(text);
	if (!end) {
		return { lead: text, rest: '' };
	}
	const cut = end.index + 1;
	return { lead: text.slice(0, cut), rest: text.slice(cut) };
}

export function splitSentences(text: string): string[] {
	const sentences: string[] = [];
	let remaining = text.trim();
	while (remaining) {
		const { lead, rest } = splitLeadSentence(remaining);
		sentences.push(lead);
		remaining = rest.trim();
	}
	return sentences;
}
