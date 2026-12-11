import type { TestProjectConfiguration } from 'vitest/config'
import { getVitestConfigFromNuxt } from '@nuxt/test-utils/config'
import { defineConfig, mergeConfig } from 'vitest/config'

export function api(rootDir: string): TestProjectConfiguration {
  return async () => mergeConfig(await getVitestConfigFromNuxt(undefined, {
    // @ts-expect-error internal flag
    nitroEnvironment: true,
    overrides: {
      rootDir,
      test: true,
      // Vitest runs the Nitro environment in Node (`nitro/vite` overrides the
      // runner to `node-worker` too); set it here so `getVitestConfigFromNuxt`
      // does not boot Miniflare while extracting the Vite config.
      nitro: {
        devServer: { runner: 'node-worker' },
      },
    },
  }), defineConfig({
    test: {
      name: 'api',
      include: ['test/api/**/*.{test,spec}.ts'],
      environment: 'nitro',
      env: {
        // Resolver tests send documents outside the app allowlist.
        GRAPHQL_ALLOW_ARBITRARY_OPERATIONS: '1',
      },
      setupFiles: ['test/api/setup.ts'],
      isolate: false,
      maxWorkers: 1,
      sequence: { groupOrder: 1 },
    },
  }))
}
