import config from '@cjournois/eslint-config-ts/react';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['dist', 'node_modules'],
	},
	...config,
	{
		// The shared React config re-enables the type-aware project service for every file,
		// undoing its own disableTypeChecked block; these build-tool configs live outside the
		// TS project graph, so opt them back out. Whitelisting them via allowDefaultProject
		// instead is not reliable here: with that setup the same tree lints clean on some runs
		// and reports all six files as unresolvable on others.
		files: ['*.js', 'public/*.js'],
		languageOptions: {
			parserOptions: { projectService: false, project: false, program: null },
		},
	},
	{
		files: ['src/vite-env.d.ts'],
		rules: {
			'spaced-comment': 'off',
		},
	},
	{
		files: ['src/**/*.{ts,tsx}'],
		rules: {
			// Reading from localStorage after mount is a legitimate hydration pattern.
			'react-hooks/set-state-in-effect': 'off',
		},
	},
	{
		// Context files co-locate the Provider component and the consumer hook.
		files: ['src/context/**/*.tsx'],
		rules: {
			'react-refresh/only-export-components': 'off',
		},
	},
	{
		files: ['test/**/*.ts', 'test/**/*.tsx'],
		rules: {
			'import/no-extraneous-dependencies': [
				'error',
				{ devDependencies: ['**/*.test.ts', '**/*.test.tsx', 'test/**/*.ts', 'test/**/*.tsx'] },
			],
			// Tests hand deliberately-malformed values to validators and swap prototype methods on
			// window; the assertions and the unbound reference are the subject under test, not slips.
			'@typescript-eslint/no-unnecessary-type-assertion': 'off',
			'@typescript-eslint/unbound-method': 'off',
		},
	},
);
