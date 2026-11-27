import { detectLocale, translate, type Locale, type MessageKey } from './index';

export const i18n = $state<{ locale: Locale }>({ locale: detectLocale(navigator.languages) });

$effect.root(() => {
  $effect(() => {
    document.documentElement.lang = i18n.locale;
    document.title = translate(i18n.locale, 'app.title');
  });
});

export const t = (key: MessageKey, params?: Record<string, string | number>) =>
  translate(i18n.locale, key, params);

export const toggleLocale = () => {
  i18n.locale = i18n.locale === 'it' ? 'en' : 'it';
};
