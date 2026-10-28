/** Browser APIs the command palette needs that neither Bun nor JSDOM provide. */
export function installCommandPaletteDomStubs(): void {
	if (typeof globalThis.ResizeObserver === 'undefined') {
		globalThis.ResizeObserver = class {
			observe() {
				/* stub */
			}

			unobserve() {
				/* stub */
			}

			disconnect() {
				/* stub */
			}
		} as unknown as typeof ResizeObserver;
	}
	// Base UI schedules work through the bare globals, which Bun only has on the JSDOM window.
	if (typeof globalThis.requestAnimationFrame === 'undefined') {
		globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
		globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
	}
	// Base UI's list walks focusable nodes with a TreeWalker, which reads the bare `NodeFilter`.
	globalThis.NodeFilter ??= window.NodeFilter;
	window.HTMLElement.prototype.scrollIntoView ??= () => {
		/* stub */
	};
	if (typeof window.matchMedia === 'undefined') {
		Object.defineProperty(window, 'matchMedia', {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addListener: () => {
					/* stub */
				},
				removeListener: () => {
					/* stub */
				},
				addEventListener: () => {
					/* stub */
				},
				removeEventListener: () => {
					/* stub */
				},
				dispatchEvent: () => false,
			}),
		});
	}
}
