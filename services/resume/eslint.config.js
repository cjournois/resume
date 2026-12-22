import config from '@cjournois/eslint-config-ts/react';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['dist', 'node_modules', '.stryker-tmp', 'reports'],
	},
	...config,
	{
		files: ['*.js', '*.mjs', 'public/*.js'],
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
			'react-hooks/set-state-in-effect': 'off',
		},
	},
	{
		files: ['test/**/*.ts', 'test/**/*.tsx'],
		rules: {
			'@typescript-eslint/no-unnecessary-type-assertion': 'off',
			'@typescript-eslint/unbound-method': 'off',
		},
	},
);
