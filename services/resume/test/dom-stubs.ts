export function installCommandPaletteDomStubs(): void {
	if (typeof globalThis.ResizeObserver === 'undefined') {
		globalThis.ResizeObserver = class {
			observe() {}

			unobserve() {}

			disconnect() {}
		} as unknown as typeof ResizeObserver;
	}
	if (typeof globalThis.requestAnimationFrame === 'undefined') {
		globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
		globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
	}
	globalThis.NodeFilter ??= window.NodeFilter;
	window.HTMLElement.prototype.scrollIntoView ??= () => {};
	if (typeof window.matchMedia === 'undefined') {
		Object.defineProperty(window, 'matchMedia', {
			writable: true,
			value: (query: string) => ({
				matches: false,
				media: query,
				onchange: null,
				addListener: () => {},
				removeListener: () => {},
				addEventListener: () => {},
				removeEventListener: () => {},
				dispatchEvent: () => false,
			}),
		});
	}
}
