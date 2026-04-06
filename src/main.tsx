import React from 'react';
import ReactDOM from 'react-dom/client';

import App from '@/app';
// eslint-disable-next-line import/extensions
import '@/globals.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
	throw new Error('Missing #root element');
}
ReactDOM.createRoot(rootEl).render(
	<React.StrictMode>
		<App />
	</React.StrictMode>,
);
