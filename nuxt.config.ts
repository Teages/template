// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: 'latest',

  experimental: {
    typescriptPlugin: true,
    typedPages: true,
    nitroViteEnvironment: true,
  },

  nitro: {
    preset: 'cloudflare-module',
    experimental: {
      tasks: true,
      asyncContext: true,
      envExpansion: true,
    },
  },

  css: ['~/assets/css/main.css'],

  vite: {
    define: {
      'import.meta.env.UPDATE_SCHEMA': false,
    },
    environments: {
      nitro: {
        resolve: {
          // Keep Pothos, GraphQL, Yoga, and Envelop in one Vite module graph
          // under workerd so schema objects and prototype augmentations are
          // never split across CJS/ESM realms.
          noExternal: [
            /^@pothos\//,
            /^graphql($|\/|-)/,
            /^@graphql-yoga\//,
            /^@envelop\//,
            /^@graphql-tools\//,
          ],
        },
      },
      ssr: {
        resolve: {
          // Keep Vue and CJS/dual-package Vue ecosystem deps in Vite's module
          // graph under workerd so `require('vue')` never hits `vue.cjs.js`.
          noExternal: [
            /^vue($|\/|-)/,
            /^@vue\//,
            /^@vueuse\//,
            /^reka-ui($|\/)/,
            /^@nuxt\/ui($|\/)/,
            /^@nuxt\/icon($|\/)/,
          ],
        },
      },
    },
    optimizeDeps: {
      include: ['gazania', 'graphql', 'better-auth/vue'],
    },
  },

  typescript: {
    appTsConfig: {
      include: [
        '../test/unit/app/**/*.ts',
      ],
    },
    serverTsConfig: {
      include: [
        '../scripts/better-auth.config.ts',
        '../scripts/schema-update-handler.ts',
        '../test/api/**/*.ts',
        '../test/e2e/utils/db/handler.ts',
        '../test/unit/server/**/*.ts',
      ],
    },
    nodeTsConfig: {
      include: [
        '../scripts/**/*.ts',
        '../*.ts',
        '../modules/*/index.ts',
        '../test/projects/*.ts',
      ],
      exclude: [
        '../scripts/better-auth.config.ts',
        '../scripts/schema-update-handler.ts',
      ],
    },
    sharedTsConfig: {
      include: [
        '../test/e2e/**/*.ts',
      ],
      exclude: [
        '../test/e2e/utils/db/handler.ts',
      ],
    },
  },

  modules: [
    '@nuxt/test-utils',
    '@nuxt/eslint',
    '@nuxt/ui',
    '@vueuse/nuxt',
    'nuxt-explicit-imports',
  ],

  explicitImports: {
    mode: 'strict',
  },

  hooks: {
    'nitro:config': (nitroConfig) => {
      if (nitroConfig.dev) {
        nitroConfig.plugins ??= []
        nitroConfig.plugins.push('~~/server/database/dev-migrate-plugin.ts')
      }
    },
  },

  $test: {
    debug: {
      hydration: true,
    },
    experimental: {
      // Nuxt's module-mutation debugger proxies runtimeConfig, which
      // @nuxt/test-utils clones while building the Vitest project.
      debugModuleMutation: false,
    },
  },

  ui: {
    fonts: false,
  },

  devtools: { enabled: true },

  eslint: {
    config: { standalone: false },
  },

  icon: {
    clientBundle: { scan: true },
  },
})
