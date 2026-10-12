import React from 'react';
import ReactDOM from 'react-dom/client';

import App from '@/app';

export function mountApp(rootEl: HTMLElement | null): void {
	if (!rootEl) {
		throw new Error('Missing #root element');
	}
	ReactDOM.createRoot(rootEl).render(
		<React.StrictMode>
			<App />
		</React.StrictMode>,
	);
}
