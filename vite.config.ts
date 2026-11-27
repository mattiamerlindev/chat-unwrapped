/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { csp } from './build/csp.ts';

export default defineConfig({
  plugins: [svelte(), csp()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
