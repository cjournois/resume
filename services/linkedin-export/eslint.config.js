import configs from '@cjournois/eslint-config-ts';
import { defineConfig } from 'eslint/config';

export default defineConfig(
	{
		ignores: ['node_modules'],
	},
	configs.strict,
	{
		// The flat-config file lives outside the TS project graph; whitelist it so the
		// type-aware parser doesn't fail trying to resolve a tsconfig for it.
		files: ['*.js'],
		languageOptions: {
			parserOptions: {
				// Pin the root so allowDefaultProject resolves regardless of the cwd the
				// linter is invoked from (root `just lint` cd's into the package).
				tsconfigRootDir: import.meta.dirname,
				projectService: {
					allowDefaultProject: ['eslint.config.js'],
				},
			},
		},
	},
	{
		// CLI entrypoint: stdout/stderr is the program's output channel, not debug noise.
		files: ['src/index.ts'],
		rules: {
			'no-console': 'off',
		},
	},
);
