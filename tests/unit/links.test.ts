import { describe, expect, it } from 'vitest';
import {
  configuredDirectContacts,
  configuredSocials,
  emailHref,
  isHttpsUrl,
  isLiveForm,
  phoneHref,
  projectHref,
  telegramHref,
  telegramLabel,
  whatsappHref,
} from '../../src/config/links';
import { siteConfig, type SiteConfig } from '../../src/config/site';

const withConfig = (patch: (c: SiteConfig) => void): SiteConfig => {
  const copy = structuredClone(siteConfig);
  patch(copy);
  return copy;
};

describe('link helpers', () => {
  it('accepts only https URLs', () => {
    expect(isHttpsUrl('https://example.com')).toBe(true);
    expect(isHttpsUrl('http://example.com')).toBe(false);
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpsUrl('#')).toBe(false);
    expect(isHttpsUrl('')).toBe(false);
  });

  it('builds Telegram links from usernames and t.me URLs', () => {
    expect(telegramHref('@larinum')).toBe('https://t.me/larinum');
    expect(telegramHref('larinum')).toBe('https://t.me/larinum');
    expect(telegramHref('https://t.me/larinum')).toBe('https://t.me/larinum');
    expect(telegramHref('https://evil.example/larinum')).toBeNull();
    expect(telegramHref('@ab')).toBeNull();
    expect(telegramHref('')).toBeNull();
    expect(telegramLabel('https://t.me/larinum')).toBe('@larinum');
  });

  it('builds email, phone and WhatsApp links', () => {
    expect(emailHref('me@example.com')).toBe('mailto:me@example.com');
    expect(emailHref('nope')).toBeNull();
    expect(phoneHref('+998 90 123-45-67')).toBe('tel:+998901234567');
    expect(phoneHref('123')).toBeNull();
    expect(whatsappHref('+998 90 123 45 67')).toBe('https://wa.me/998901234567');
    expect(whatsappHref('https://wa.me/998901234567')).toBe('https://wa.me/998901234567');
    expect(whatsappHref('https://example.com')).toBeNull();
  });

  it('shows a project URL only when it is https', () => {
    expect(projectHref('https://youknow.example')).toBe('https://youknow.example');
    expect(projectHref('')).toBeNull();
    expect(projectHref('youknow.uz')).toBeNull();
  });
});

describe('site config', () => {
  it('ships only the links Timur gave on 19.12 (nothing guessed)', () => {
    expect(configuredSocials()).toEqual([]);
    expect(configuredDirectContacts().map((l) => [l.key, l.href])).toEqual([['telegram', 'https://t.me/LarinumMm']]);
    expect(siteConfig.projectLinks).toEqual({
      youknow: 'https://uknow-sooty.vercel.app/',
      uknowAi: 'https://t.me/Uknow_AI',
      prod: '',
      content: '',
    });
  });

  it('starts in demo mode', () => {
    expect(siteConfig.contact.mode).toBe('demo');
    expect(isLiveForm()).toBe(false);
  });

  it('turns on live mode only with a valid https endpoint', () => {
    expect(isLiveForm(withConfig((c) => (c.contact.mode = 'live')))).toBe(false);
    expect(
      isLiveForm(
        withConfig((c) => {
          c.contact.mode = 'live';
          c.contact.formEndpoint = 'http://insecure.example/form';
        }),
      ),
    ).toBe(false);
    expect(
      isLiveForm(
        withConfig((c) => {
          c.contact.mode = 'live';
          c.contact.formEndpoint = 'https://formspree.io/f/abc';
        }),
      ),
    ).toBe(true);
  });

  it('renders configured contacts and socials, skipping invalid ones', () => {
    const cfg = withConfig((c) => {
      c.contact.telegram = '@larinum';
      c.contact.email = 'bad-email';
      c.socials.youtube = 'https://www.youtube.com/@example';
      c.socials.instagram = 'instagram.com/example';
    });
    expect(configuredDirectContacts(cfg).map((l) => l.key)).toEqual(['telegram']);
    expect(configuredSocials(cfg).map((l) => l.key)).toEqual(['youtube']);
  });

  it('keeps the Uknow AI channel apart from the personal contacts', () => {
    expect(siteConfig.contact.telegram.toLowerCase()).not.toContain('uknow');
    expect(JSON.stringify(siteConfig.socials).toLowerCase()).not.toContain('uknow');
    expect(projectHref(siteConfig.projectLinks.uknowAi)).toBe('https://t.me/Uknow_AI');
  });
});
