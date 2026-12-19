import { describe, expect, it } from 'vitest';
import {
  briefFileName,
  briefPayload,
  buildBriefText,
  normalize,
  validateBrief,
  validateContact,
  type BriefInput,
} from '../../src/scripts/brief';
import { serviceIds } from '../../src/data/services';
import { ru } from '../../src/i18n/ru';

const valid: BriefInput = {
  name: 'Азиз',
  method: 'telegram',
  contact: '@aziz_shop',
  service: 'web',
  description: 'Нужен лендинг для кофейни с меню и формой заявки.',
  budget: '',
  deadline: '',
};

describe('validateBrief', () => {
  it('accepts a complete brief', () => {
    expect(validateBrief(valid, serviceIds)).toEqual({});
  });

  it('requires name, contact, service and a 20+ character description', () => {
    const errors = validateBrief(
      { name: ' ', method: 'telegram', contact: '', service: '', description: 'коротко', budget: '', deadline: '' },
      serviceIds,
    );
    expect(errors).toEqual({ name: 'name', contact: 'contact', service: 'service', description: 'description' });
  });

  it('rejects unknown service ids but accepts "other"', () => {
    expect(validateBrief({ ...valid, service: 'hacking' }, serviceIds).service).toBe('service');
    expect(validateBrief({ ...valid, service: 'other' }, serviceIds).service).toBeUndefined();
  });

  it('limits long fields', () => {
    expect(validateBrief({ ...valid, name: 'a'.repeat(81) }, serviceIds).name).toBe('tooLong');
    expect(validateBrief({ ...valid, description: 'a'.repeat(2001) }, serviceIds).description).toBe('tooLong');
    expect(validateBrief({ ...valid, budget: 'a'.repeat(121) }, serviceIds).budget).toBe('tooLong');
  });

  it('treats an unknown method as "other" (any non-empty contact)', () => {
    expect(validateBrief({ ...valid, method: 'pigeon', contact: 'на ресепшене' }, serviceIds)).toEqual({});
  });
});

describe('validateContact', () => {
  it('checks email', () => {
    expect(validateContact('email', 'name@example.com')).toBeNull();
    expect(validateContact('email', 'name@example')).toBe('email');
  });

  it('checks phone and WhatsApp numbers', () => {
    expect(validateContact('phone', '+998 90 123 45 67')).toBeNull();
    expect(validateContact('whatsapp', '998901234567')).toBeNull();
    expect(validateContact('phone', '12345')).toBe('phone');
    expect(validateContact('phone', 'call me')).toBe('phone');
  });

  it('checks Telegram usernames, links and numbers', () => {
    expect(validateContact('telegram', '@aziz_shop')).toBeNull();
    expect(validateContact('telegram', 'aziz_shop')).toBeNull();
    expect(validateContact('telegram', 'https://t.me/aziz_shop')).toBeNull();
    expect(validateContact('telegram', '+998901234567')).toBeNull();
    expect(validateContact('telegram', '@a')).toBe('telegram');
  });

  it('accepts anything non-empty for "other"', () => {
    expect(validateContact('other', 'Instagram: @shop')).toBeNull();
    expect(validateContact('other', '')).toBe('contact');
  });
});

describe('normalize', () => {
  it('trims, collapses spaces and strips control characters', () => {
    const n = normalize({ ...valid, name: '  Азиз \u0007 Каримов  ', description: 'Строка 1\r\n\r\n\r\n\r\nСтрока 2  ' });
    expect(n.name).toBe('Азиз Каримов');
    expect(n.description).toBe('Строка 1\n\nСтрока 2');
  });
});

describe('buildBriefText', () => {
  const ctx = {
    labels: ru.contact.brief,
    methodLabel: 'Telegram',
    serviceLabel: ru.services.items.web.title,
    date: new Date(2026, 11, 19),
  };

  it('produces a readable plain-text brief', () => {
    const text = buildBriefText(valid, ctx);
    expect(text).toContain(ru.contact.brief.heading);
    expect(text).toContain('Дата: 2026-12-19');
    expect(text).toContain('Имя: Азиз');
    expect(text).toContain('Контакт: Telegram, @aziz_shop');
    expect(text).toContain('Услуга: Сайты и лендинги');
    expect(text).toContain(`Бюджет: ${ru.contact.brief.empty}`);
    expect(text).toContain(valid.description);
  });

  it('keeps markup as plain text', () => {
    const text = buildBriefText({ ...valid, name: '<img src=x onerror=alert(1)>' }, ctx);
    expect(text).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('briefFileName and payload', () => {
  it('builds a safe dated file name', () => {
    expect(briefFileName('brief-larinum', new Date(2026, 0, 5))).toBe('brief-larinum-2026-01-05.txt');
    expect(briefFileName('../../etc', new Date(2026, 0, 5))).toBe('etc-2026-01-05.txt');
  });

  it('sends only typed fields plus language', () => {
    expect(briefPayload(valid, 'ru')).toEqual({
      name: 'Азиз',
      contactMethod: 'telegram',
      contact: '@aziz_shop',
      service: 'web',
      description: valid.description,
      budget: '',
      deadline: '',
      language: 'ru',
    });
  });
});
