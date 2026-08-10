import config from '@cjournois/eslint-config-ts/react';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['dist', 'node_modules'],
	},
	...config,
	{
		// The shared React preset forces type-aware parsing on every file; these are outside the TS program.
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
			// Tests feed malformed values to validators and swap window prototype methods on purpose.
			'@typescript-eslint/no-unnecessary-type-assertion': 'off',
			'@typescript-eslint/unbound-method': 'off',
		},
	},
);
