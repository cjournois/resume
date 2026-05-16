import configs from '@cjournois/eslint-config-ts/react';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['dist', 'node_modules'],
	},
	configs.strict,
	{
		files: ['src/vite-env.d.ts'],
		rules: {
			'spaced-comment': 'off',
		},
	},
	{
		files: ['vite.config.js', 'vite.plugins.js', 'postcss.config.js', 'tailwind.config.js'],
		rules: {
			'import/no-extraneous-dependencies': 'off',
		},
	},
	{
		files: ['test/**/*.ts', 'test/**/*.tsx'],
		rules: {
			'import/no-extraneous-dependencies': [
				'error',
				{ devDependencies: ['**/*.test.ts', '**/*.test.tsx', 'test/**/*.ts', 'test/**/*.tsx'] },
			],
		},
	},
);
