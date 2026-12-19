/**
 * Turns raw config values into safe, real links.
 * Rule: if a value is empty or does not look valid, the helper returns null
 * and the UI renders nothing. No "#", no javascript:, no guessed profiles.
 */
import { siteConfig, type SiteConfig } from './site';

export type SocialKey = keyof SiteConfig['socials'];
export type DirectKey = 'telegram' | 'whatsapp' | 'email' | 'phone';

export interface ResolvedLink {
  key: string;
  href: string;
  label: string;
  external: boolean;
}

const HTTPS_URL = /^https:\/\/[^\s/$.?#][^\s]*$/i;

export function isHttpsUrl(value: string): boolean {
  return HTTPS_URL.test(value.trim());
}

export function telegramHref(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (isHttpsUrl(v)) return /^https:\/\/(t\.me|telegram\.me)\/[A-Za-z0-9_+]/i.test(v) ? v : null;
  const name = v.replace(/^@/, '');
  return /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(name) ? `https://t.me/${name}` : null;
}

export function telegramLabel(value: string): string {
  const v = value.trim();
  const m = v.match(/t(?:elegram)?\.me\/([^/?#]+)/i);
  return '@' + (m ? m[1] : v.replace(/^@/, ''));
}

export function emailHref(value: string): string | null {
  const v = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? `mailto:${v}` : null;
}

export function phoneDigits(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

export function phoneHref(value: string): string | null {
  const d = phoneDigits(value.trim());
  return /^\+?\d{9,15}$/.test(d) ? `tel:${d}` : null;
}

export function whatsappHref(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (isHttpsUrl(v)) return /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(v) ? v : null;
  const d = phoneDigits(v).replace(/^\+/, '');
  return /^\d{9,15}$/.test(d) ? `https://wa.me/${d}` : null;
}

const SOCIAL_LABELS: Record<SocialKey, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  telegram: 'Telegram',
  linkedin: 'LinkedIn',
  github: 'GitHub',
};

/** Only configured, valid https social links, in a stable order. */
export function configuredSocials(config: SiteConfig = siteConfig): ResolvedLink[] {
  const order: SocialKey[] = ['youtube', 'instagram', 'tiktok', 'telegram', 'linkedin', 'github'];
  const out: ResolvedLink[] = [];
  for (const key of order) {
    const raw = config.socials[key];
    const href = key === 'telegram' ? telegramHref(raw) : isHttpsUrl(raw) ? raw.trim() : null;
    if (href) out.push({ key, href, label: SOCIAL_LABELS[key], external: true });
  }
  return out;
}

/** Only configured, valid direct contact links (messengers, email, phone). */
export function configuredDirectContacts(config: SiteConfig = siteConfig): ResolvedLink[] {
  const c = config.contact;
  const out: ResolvedLink[] = [];
  const tg = telegramHref(c.telegram);
  if (tg) out.push({ key: 'telegram', href: tg, label: telegramLabel(c.telegram), external: true });
  const wa = whatsappHref(c.whatsapp);
  if (wa) out.push({ key: 'whatsapp', href: wa, label: 'WhatsApp', external: true });
  const em = emailHref(c.email);
  if (em) out.push({ key: 'email', href: em, label: c.email.trim(), external: false });
  const ph = phoneHref(c.phone);
  if (ph) out.push({ key: 'phone', href: ph, label: c.phone.trim(), external: false });
  return out;
}

/** The form sends data only when mode is 'live' AND a valid https endpoint exists. */
export function isLiveForm(config: SiteConfig = siteConfig): boolean {
  return config.contact.mode === 'live' && isHttpsUrl(config.contact.formEndpoint);
}

/** A project URL is shown only if it is a valid https URL. */
export function projectHref(value: string): string | null {
  return isHttpsUrl(value) ? value.trim() : null;
}
