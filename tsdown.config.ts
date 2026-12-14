import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['./src/index.ts'],

  platform: 'neutral',
  fixedExtension: true,
  exports: { devExports: true },

  publint: true,
  attw: true,
})
