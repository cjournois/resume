import configs from '@cjournois/eslint-config-ts';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['node_modules'],
	},
	configs.strict,
	{
		// CLI entrypoint: stdout/stderr is the program's output channel, not debug noise.
		files: ['src/index.ts'],
		rules: {
			'no-console': 'off',
		},
	},
);
