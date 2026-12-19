import { describe, expect, it } from 'vitest';
import { ru } from '../../src/i18n/ru';
import { uz } from '../../src/i18n/uz';
import { en } from '../../src/i18n/en';
import { format, localePath, isLocale } from '../../src/i18n';
import { serviceIds } from '../../src/data/services';

type Tree = unknown;

/** Flattens a dictionary into "path -> value" pairs, arrays included. */
function flatten(node: Tree, prefix = ''): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (Array.isArray(node)) {
    out.set(`${prefix}#length`, node.length);
    node.forEach((v, i) => flatten(v, `${prefix}[${i}]`).forEach((val, key) => out.set(key, val)));
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      flatten(v, prefix ? `${prefix}.${k}` : k).forEach((val, key) => out.set(key, val));
    }
  } else {
    out.set(prefix, node);
  }
  return out;
}

const dicts = { ru, uz, en };
const flat = Object.fromEntries(Object.entries(dicts).map(([k, v]) => [k, flatten(v)])) as Record<
  keyof typeof dicts,
  Map<string, unknown>
>;

/** Strings that may legitimately be empty (a service without an extra note). */
const mayBeEmpty = (key: string) => /^services\.items\.\w+\.note$/.test(key);

describe('dictionaries', () => {
  it('uz and en have exactly the same keys and array lengths as ru', () => {
    const ruKeys = [...flat.ru.keys()].sort();
    for (const lang of ['uz', 'en'] as const) {
      expect([...flat[lang].keys()].sort()).toEqual(ruKeys);
      for (const key of ruKeys.filter((k) => k.endsWith('#length'))) {
        expect(flat[lang].get(key), `${lang}: ${key}`).toBe(flat.ru.get(key));
      }
    }
  });

  it('has no empty strings', () => {
    for (const [lang, map] of Object.entries(flat)) {
      for (const [key, value] of map) {
        if (typeof value === 'string' && !mayBeEmpty(key)) {
          expect(value.trim().length, `${lang}: ${key} is empty`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('empty notes are empty in every language at once', () => {
    for (const [key, value] of flat.ru) {
      if (mayBeEmpty(key)) {
        const empty = value === '';
        expect(flat.uz.get(key) === '', `uz ${key}`).toBe(empty);
        expect(flat.en.get(key) === '', `en ${key}`).toBe(empty);
      }
    }
  });

  it('uses no long dashes in public copy', () => {
    for (const [lang, map] of Object.entries(flat)) {
      for (const [key, value] of map) {
        if (typeof value === 'string') expect(/[\u2013\u2014]/.test(value), `${lang}: ${key}`).toBe(false);
      }
    }
  });

  it('English and Uzbek texts contain no Cyrillic letters', () => {
    for (const lang of ['uz', 'en'] as const) {
      for (const [key, value] of flat[lang]) {
        if (typeof value === 'string') expect(/[А-Яа-яЁё]/.test(value), `${lang}: ${key}`).toBe(false);
      }
    }
  });

  it('Uzbek uses the proper oʻ / gʻ letters, not ASCII apostrophes', () => {
    for (const [key, value] of flat.uz) {
      if (typeof value === 'string') {
        expect(/[oOgG]['‘’`]/.test(value), `uz: ${key} -> ${value}`).toBe(false);
      }
    }
  });

  it('keeps the exact demo notice from the brief', () => {
    expect(ru.contact.demo).toBe(
      'Тестовая версия: заявка не отправлена. Скопируйте или сохраните бриф и отправьте его после подключения контактов.',
    );
    expect(en.contact.demo).toContain('has not been sent');
    expect(uz.contact.demo).toContain('yuborilmadi');
  });

  it('has six FAQ items and the seven services of the catalogue in every language', () => {
    expect(serviceIds).toHaveLength(7);
    for (const d of Object.values(dicts)) {
      expect(d.faq.items).toHaveLength(6);
      expect(Object.keys(d.services.items).sort()).toEqual([...serviceIds].sort());
    }
  });

  it('closes every *accent* mark and uses accents on the same keys in every language', () => {
    for (const [lang, map] of Object.entries(flat)) {
      for (const [key, value] of map) {
        if (typeof value !== 'string') continue;
        const marks = (value.match(/\*/g) ?? []).length;
        expect(marks % 2, `${lang}: ${key} has an unclosed *`).toBe(0);
        expect(value.includes('**'), `${lang}: ${key} has an empty accent`).toBe(false);
        const ruHas = String(flat.ru.get(key) ?? '').includes('*');
        expect(value.includes('*'), `${lang}: ${key} accent differs from ru`).toBe(ruHas);
      }
    }
  });

  it('keeps the house style: no emoji and no "not just X, it is Y" clichés', () => {
    const emoji = /\p{Extended_Pictographic}/u;
    const cliche = /не просто .{1,40}, (это|а)|not just .{1,40}, (it|but)/i;
    for (const [lang, map] of Object.entries(flat)) {
      for (const [key, value] of map) {
        if (typeof value !== 'string') continue;
        expect(emoji.test(value), `${lang}: ${key} has an emoji`).toBe(false);
        expect(cliche.test(value), `${lang}: ${key}`).toBe(false);
      }
    }
  });

  it('declares the right html lang codes', () => {
    expect(ru.meta.htmlLang).toBe('ru');
    expect(uz.meta.htmlLang).toBe('uz-Latn');
    expect(en.meta.htmlLang).toBe('en');
  });
});

describe('i18n helpers', () => {
  it('formats placeholders', () => {
    expect(format('Shown: {n}', { n: 3 })).toBe('Shown: 3');
    expect(format('{a} and {b}', { a: 'x' })).toBe('x and {b}');
  });

  it('builds locale paths', () => {
    expect(localePath('ru')).toBe('/');
    expect(localePath('uz')).toBe('/uz/');
    expect(localePath('en')).toBe('/en/');
  });

  it('recognises locales', () => {
    expect(isLocale('uz')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
