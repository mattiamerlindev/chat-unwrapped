/** Public identity of the site, shared by the landing pages, build scripts and share card. */
export const SITE = {
  name: 'Chat Unwrapped',
  origin: 'https://chatunwrapped.com',
  host: 'chatunwrapped.com',
  repo: 'https://github.com/mattiamerlindev/chat-unwrapped',
  author: { name: 'Mattia Merlin', url: 'https://mattiamerlin.com' },
  themeColor: '#3a1c71',
  /** Google Search Console ownership token; public by design. */
  googleSiteVerification: '_r5Ms_33IhRMFxUvKn7TekQQbTBK08PIH1KzGN5rnLY',
} as const;
