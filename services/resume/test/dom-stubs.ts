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
	// Base UI and cmdk schedule work through the bare globals, which Bun only has on the JSDOM window.
	if (typeof globalThis.requestAnimationFrame === 'undefined') {
		globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
		globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
	}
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
