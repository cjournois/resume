import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { resumeVitePlugins } from './vite.plugins';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');

	return {
		root: path.resolve(__dirname, 'public'),
		build: {
			outDir: path.resolve(__dirname, 'dist'),
			emptyOutDir: true,
			// Kept apart from public/assets so only hashed files are cached as immutable.
			assetsDir: 'static',
		},
		plugins: resumeVitePlugins({ siteUrl: env.VITE_SITE_URL }),
		resolve: {
			alias: {
				'@': path.resolve(__dirname, './src'),
			},
		},
		test: {
			root: path.resolve(__dirname),
			environment: 'jsdom',
			globals: true,
			coverage: {
				reporter: ['text', 'text-summary'],
				exclude: ['src/**/index.ts', '**/*.d.ts', 'test/**', 'public/**', '**/virtual-resume-locales*'],
			},
		},
	};
});
