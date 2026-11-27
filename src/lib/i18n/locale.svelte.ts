import { detectLocale, translate, type Locale, type MessageKey } from './index';

// Each landing page is in one language, so the story follows the page, not the browser.
export const i18n = $state<{ locale: Locale }>({
  locale: detectLocale([document.documentElement.lang]),
});

export const t = (key: MessageKey, params?: Record<string, string | number>) =>
  translate(i18n.locale, key, params);
