export function shortName(name: string): string {
	const words = name.trim().split(/\s+/);
	if (words.length < 2) {
		return name.trim();
	}
	return `${words[0].charAt(0)}. ${words[words.length - 1]}`;
}

export function installPrintTitle(printTitle: string): () => void {
	let screenTitle = document.title;

	const onBeforePrint = () => {
		screenTitle = document.title;
		document.title = printTitle;
	};
	const onAfterPrint = () => {
		document.title = screenTitle;
	};

	window.addEventListener('beforeprint', onBeforePrint);
	window.addEventListener('afterprint', onAfterPrint);
	return () => {
		window.removeEventListener('beforeprint', onBeforePrint);
		window.removeEventListener('afterprint', onAfterPrint);
	};
}
