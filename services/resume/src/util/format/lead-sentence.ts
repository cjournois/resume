const SENTENCE_END = /[.!?](?=\s)/;

export function splitLeadSentence(text: string): { lead: string; rest: string } {
	const end = SENTENCE_END.exec(text);
	if (!end) {
		return { lead: text, rest: '' };
	}
	const cut = end.index + 1;
	return { lead: text.slice(0, cut), rest: text.slice(cut) };
}
