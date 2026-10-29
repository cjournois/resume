import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = path.join(import.meta.dirname, '..', 'src');
for (const f of new Bun.Glob('**/*.ts').scanSync(src)) {
	if (f.endsWith('.d.ts')) {
		continue;
	}
	await import(pathToFileURL(path.join(src, f)).href);
}
