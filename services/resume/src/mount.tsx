import React from 'react';
import ReactDOM from 'react-dom/client';

import App from '@/app';
import { type InitialResumeRoute, loadInitialRoute } from '@/util/resume/initial-route';

function tree(initial?: InitialResumeRoute) {
	return (
		<React.StrictMode>
			<App initial={initial} />
		</React.StrictMode>
	);
}

export function mountApp(rootEl: HTMLElement | null): Promise<void> {
	if (!rootEl) {
		throw new Error('Missing #root element');
	}
	if (!rootEl.hasChildNodes()) {
		ReactDOM.createRoot(rootEl).render(tree());
		return Promise.resolve();
	}
	return loadInitialRoute(window.location.pathname)
		.catch(() => null)
		.then((initial) => {
			if (initial) {
				ReactDOM.hydrateRoot(rootEl, tree(initial));
			} else {
				ReactDOM.createRoot(rootEl).render(tree());
			}
		});
}
