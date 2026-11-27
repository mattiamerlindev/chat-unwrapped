import type { Plugin } from 'vite';
import { LANDINGS } from '../src/landing/content';
import { renderBody, renderHead } from '../src/landing/render';

/** Fills each landing page's HTML shell with its static, crawlable content. */
export function landing(): Plugin {
  return {
    name: 'landing',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = ctx.path.startsWith('/it/') ? LANDINGS.it : LANDINGS.en;
        return html
          .replace('<!--landing-head-->', renderHead(page))
          .replace('<!--landing-body-->', renderBody(page));
      },
    },
  };
}

/** Preloads the one font file the landing shows above the fold (Latin subset, variable weight). */
export function preloadFont(): Plugin {
  return {
    name: 'preload-font',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_, ctx) {
        const font = Object.keys(ctx.bundle ?? {}).find((name) =>
          /bricolage-grotesque-latin-wght-normal-[\w-]+\.woff2$/.test(name),
        );
        if (!font) return [];
        return [
          {
            tag: 'link',
            attrs: {
              rel: 'preload',
              href: `/${font}`,
              as: 'font',
              type: 'font/woff2',
              crossorigin: '',
            },
            injectTo: 'head',
          },
        ];
      },
    },
  };
}
