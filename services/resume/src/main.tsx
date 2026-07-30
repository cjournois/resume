import React from 'react';
import ReactDOM from 'react-dom/client';

import App from '@/app';

// WARN: globals.css must be imported first — it declares the cascade-layer order, and CSS fixes that
// order at the first mention of a layer name.
import '@/globals.css';
import '@cjournois/ui-components/styles.css';
import '@/brand.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
	throw new Error('Missing #root element');
}
ReactDOM.createRoot(rootEl).render(
	<React.StrictMode>
		<App />
	</React.StrictMode>,
);
