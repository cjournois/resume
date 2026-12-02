import { mountApp } from '@/mount';

// WARN: globals.css must be imported first — CSS fixes layer order at the first mention of a layer name.
import '@/globals.css';
import '@cjournois/ui-components-ts/styles.css';
import '@/brand.css';

mountApp(document.getElementById('root'));
