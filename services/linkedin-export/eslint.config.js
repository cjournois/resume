import config from '@cjournois/eslint-config-ts';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['node_modules'],
	},
	...config,
	{
		files: ['src/index.ts'],
		rules: {
			'no-console': 'off',
		},
	},
);
