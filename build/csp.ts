import type { Plugin } from 'vite';

// Chat data must never leave the browser: no third-party origins, no outbound requests.
// 'unsafe-inline' styles are required by Svelte transitions, which inject <style> elements.
// 'wasm-unsafe-eval' lets the opt-in mood model compile its WebAssembly runtime; it allows no JS eval.
export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// Build only: the dev server needs a websocket for HMR.
export function csp(): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        },
      ],
    },
  };
}
