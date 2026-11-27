/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { csp } from './build/csp.ts';
import { landing, preloadFont } from './build/landing.ts';

// onnxruntime-web references its WebGPU build (27 MB), which Vite would emit. The mood worker
// points the runtime at the CPU build in public/ort/ instead, so this copy is never requested.
const dropUnusedOrtWasm = (): Plugin => ({
  name: 'drop-unused-ort-wasm',
  apply: 'build',
  generateBundle(_, bundle) {
    for (const name of Object.keys(bundle)) {
      // Deleting from the bundle object is how Rollup plugins drop an emitted file.
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      if (/ort-wasm[^/]*\.wasm$/.test(name)) delete bundle[name];
    }
  },
});

export default defineConfig({
  plugins: [svelte(), landing(), preloadFont(), csp()],
  build: {
    rollupOptions: {
      // Two static landing pages, one per language.
      input: { en: 'index.html', it: 'it/index.html' },
    },
  },
  worker: {
    format: 'es',
    plugins: () => [dropUnusedOrtWasm()],
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
