import type { Locale } from '../config/site';
import { ru, type Dict } from './ru';
import { uz } from './uz';
import { en } from './en';

export type { Dict };
export type { Locale };

export const locales: readonly Locale[] = ['ru', 'uz', 'en'] as const;
export const defaultLocale: Locale = 'ru';

/**
 * Short words stay on the line with the word after them (a no-break space), so a line
 * never ends in «в», «и» or «a». Applied once, to every string of a dictionary.
 */
const shortWords: Record<Locale, RegExp> = {
  ru: /(^|[\s(«])(в|во|к|ко|с|со|у|о|об|и|а|я|на|по|за|из|до|от|не|ни|но)\s/giu,
  uz: /(^|[\s(«])(va|bu|u)\s/giu,
  en: /(^|[\s(“])(a|an|A|An|I|to)\s/gu,
};

function bindShortWords<T>(value: T, re: RegExp): T {
  if (typeof value === 'string') {
    const once = (s: string) => s.replace(re, (_m, pre: string, word: string) => `${pre}${word}\u00a0`);
    // Twice, because neighbours such as «и в» share the space between them.
    // A middle dot stays with the word before it, so a line never starts or ends with a lone «·».
    return once(once(value)).replace(/ · /g, '\u00a0· ') as T;
  }
  if (Array.isArray(value)) return value.map((v: unknown) => bindShortWords(v, re)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, bindShortWords(v, re)])) as T;
  }
  return value;
}

export const dictionaries: Record<Locale, Dict> = {
  ru: bindShortWords(ru, shortWords.ru),
  uz: bindShortWords(uz, shortWords.uz) as Dict,
  en: bindShortWords(en, shortWords.en) as Dict,
};

export const languageNames: Record<Locale, { short: string; native: string }> = {
  ru: { short: 'RU', native: 'Русский' },
  uz: { short: 'UZ', native: 'Oʻzbekcha' },
  en: { short: 'EN', native: 'English' },
};

/** hreflang values for <link rel="alternate">. */
export const hreflang: Record<Locale, string> = { ru: 'ru', uz: 'uz', en: 'en' };

export function t(locale: Locale): Dict {
  return dictionaries[locale];
}

/** Home page path for a locale: ru lives at the root, others under their prefix. */
export function localePath(locale: Locale): string {
  return locale === defaultLocale ? '/' : `/${locale}/`;
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/** Replaces {name} placeholders. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => (key in values ? String(values[key]) : `{${key}}`));
}
