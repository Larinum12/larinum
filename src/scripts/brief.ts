/**
 * Pure logic of the project brief: validation, normalisation and plain-text export.
 * No DOM access here, so it is covered by unit tests (tests/unit/brief.test.ts).
 */

export const contactMethods = ['telegram', 'whatsapp', 'email', 'phone', 'other'] as const;
export type ContactMethod = (typeof contactMethods)[number];

export interface BriefInput {
  name: string;
  method: string;
  contact: string;
  service: string;
  description: string;
  budget: string;
  deadline: string;
}

export type BriefField = keyof BriefInput;

export type BriefErrorCode =
  | 'name'
  | 'contact'
  | 'email'
  | 'phone'
  | 'telegram'
  | 'service'
  | 'description'
  | 'tooLong';

export type BriefErrors = Partial<Record<BriefField, BriefErrorCode>>;

export const LIMITS = {
  name: 80,
  contact: 120,
  description: 2000,
  budget: 120,
  deadline: 120,
  descriptionMin: 20,
} as const;

/** Trims, collapses inner whitespace on single-line fields and removes control characters. */
export function normalize(input: BriefInput): BriefInput {
  const line = (v: string) =>
    v
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const text = (v: string) =>
    v
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  return {
    name: line(input.name),
    method: line(input.method),
    contact: line(input.contact),
    service: line(input.service),
    description: text(input.description),
    budget: line(input.budget),
    deadline: line(input.deadline),
  };
}

export function isContactMethod(value: string): value is ContactMethod {
  return (contactMethods as readonly string[]).includes(value);
}

export function validateContact(method: string, value: string): BriefErrorCode | null {
  if (!value) return 'contact';
  if (value.length > LIMITS.contact) return 'tooLong';
  switch (method) {
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? null : 'email';
    case 'phone':
    case 'whatsapp': {
      const digits = value.replace(/\D/g, '');
      return /^[+\d\s().-]+$/.test(value) && digits.length >= 9 && digits.length <= 15 ? null : 'phone';
    }
    case 'telegram': {
      const v = value.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^@/, '');
      const isUsername = /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v);
      const digits = value.replace(/\D/g, '');
      const isPhone = /^[+\d\s().-]+$/.test(value) && digits.length >= 9 && digits.length <= 15;
      return isUsername || isPhone ? null : 'telegram';
    }
    default:
      return null;
  }
}

/** Returns an empty object when the brief is valid. */
export function validateBrief(raw: BriefInput, serviceIds: readonly string[]): BriefErrors {
  const b = normalize(raw);
  const errors: BriefErrors = {};

  if (!b.name) errors.name = 'name';
  else if (b.name.length > LIMITS.name) errors.name = 'tooLong';

  const method = isContactMethod(b.method) ? b.method : 'other';
  const contactError = validateContact(method, b.contact);
  if (contactError) errors.contact = contactError;

  if (!b.service || (b.service !== 'other' && !serviceIds.includes(b.service))) errors.service = 'service';

  if (b.description.length < LIMITS.descriptionMin) errors.description = 'description';
  else if (b.description.length > LIMITS.description) errors.description = 'tooLong';

  if (b.budget.length > LIMITS.budget) errors.budget = 'tooLong';
  if (b.deadline.length > LIMITS.deadline) errors.deadline = 'tooLong';

  return errors;
}

export interface BriefLabels {
  heading: string;
  date: string;
  name: string;
  contact: string;
  service: string;
  description: string;
  budget: string;
  deadline: string;
  empty: string;
}

export interface BriefContext {
  labels: BriefLabels;
  /** Human-readable name of the chosen contact method, e.g. "Telegram". */
  methodLabel: string;
  /** Human-readable name of the chosen service. */
  serviceLabel: string;
  date: Date;
}

export function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Plain text brief. Rendered with textContent / Blob only, never as HTML. */
export function buildBriefText(raw: BriefInput, ctx: BriefContext): string {
  const b = normalize(raw);
  const L = ctx.labels;
  const or = (v: string) => v || L.empty;
  const lines = [
    L.heading,
    '='.repeat(Math.min(L.heading.length, 60)),
    '',
    `${L.date}: ${isoDate(ctx.date)}`,
    `${L.name}: ${or(b.name)}`,
    `${L.contact}: ${b.contact ? `${ctx.methodLabel}, ${b.contact}` : L.empty}`,
    `${L.service}: ${or(ctx.serviceLabel)}`,
    `${L.budget}: ${or(b.budget)}`,
    `${L.deadline}: ${or(b.deadline)}`,
    '',
    `${L.description}:`,
    or(b.description),
    '',
  ];
  return lines.join('\n');
}

export function briefFileName(base: string, date: Date): string {
  const safe = base.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '') || 'brief';
  return `${safe}-${isoDate(date)}.txt`;
}

/** JSON payload for a live endpoint. Only the fields the visitor typed, plus language. */
export function briefPayload(raw: BriefInput, lang: string): Record<string, string> {
  const b = normalize(raw);
  return {
    name: b.name,
    contactMethod: b.method,
    contact: b.contact,
    service: b.service,
    description: b.description,
    budget: b.budget,
    deadline: b.deadline,
    language: lang,
  };
}
