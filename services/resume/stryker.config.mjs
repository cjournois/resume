import { defineConfig } from '@cjournois/stryker-config-ts';

export default defineConfig({ bun: { bunArgs: ['--isolate'] } });
