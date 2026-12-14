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
