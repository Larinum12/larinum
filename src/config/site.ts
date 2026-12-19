/**
 * SINGLE SOURCE OF TRUTH for identity, contacts, social links, portrait and form mode.
 *
 * Photos: Timur's photos (19.12.2026) are bundled from src/assets/photos via src/data/photos.ts.
 * The src fields below only REPLACE them when filled (a file in /public or an https URL):
 *   - hero portrait (cut-out PNG) -> identity.portrait.src
 *   - main photo for About -> identity.aboutPhoto.src
 *   - scene images (Prod robot, Uknow statue) -> scenes.*.src
 * Everything else Timur adds later goes HERE and nowhere else:
 *   - email / phone / Telegram / WhatsApp -> contact.*
 *   - YouTube, Instagram, TikTok, Telegram channel, LinkedIn, GitHub -> socials.*
 *   - form delivery         -> contact.mode = 'live' and contact.formEndpoint
 *   - public project URLs   -> projectLinks.*
 *
 * Empty string = "not connected yet". Empty values are never rendered as links.
 * Never put API keys, passwords or tokens in this file: it is public frontend code.
 * See README.md, section "How to add contacts".
 */

export type Locale = 'ru' | 'uz' | 'en';

export type ContactMode = 'demo' | 'live';

export interface SiteConfig {
  /** Public URL, e.g. "https://larinum.netlify.app". Netlify builds fill it automatically via the URL env var. */
  siteUrl: string;
  identity: {
    fullName: string;
    displayName: string;
    alias: string;
    initials: string;
    portrait: {
      /**
       * Hero photo that stands in front of the giant LARINUM word.
       * Best: PNG or WebP with a transparent background, portrait 4:5, at least 1200 px tall.
       * Path inside /public (e.g. "/images/portrait.png") or a full https URL. Empty = the bundled portrait.
       */
      src: string;
      alt: Record<Locale, string>;
      /** Show the photo in black and white so the cosmic light colours it. */
      grayscale: boolean;
    };
    /** Main photo for the About section (any background, 3:4 or 4:5). Empty = the bundled desk photo. */
    aboutPhoto: {
      src: string;
      alt: Record<Locale, string>;
    };
  };
  /**
   * Art for the startup scenes. Empty = the bundled art (Prod: obsidian robot, Uknow: marble statue in front of Registan).
   * Paths inside /public, e.g. "/images/prod-robot.png". Transparent or pure black backgrounds blend best.
   */
  scenes: {
    prod: { src: string; alt: Record<Locale, string> };
    youknow: { src: string; alt: Record<Locale, string> };
  };
  contact: {
    /** 'demo': the form never sends anything. 'live': the form POSTs JSON to formEndpoint. */
    mode: ContactMode;
    /** e.g. "name@example.com" */
    email: string;
    /** International format, e.g. "+998901234567" */
    phone: string;
    /** Username without @ or a full https://t.me/... link */
    telegram: string;
    /** International number, digits only or with +, e.g. "+998901234567" */
    whatsapp: string;
    /** https endpoint that accepts JSON (Formspree, Netlify Function, own API). */
    formEndpoint: string;
  };
  socials: {
    youtube: string;
    instagram: string;
    tiktok: string;
    telegram: string;
    linkedin: string;
    github: string;
  };
  location: {
    country: string;
  };
  /** Public project URLs. Only add a URL after checking that it opens. */
  projectLinks: {
    youknow: string;
    /** Telegram channel of Uknow AI. */
    uknowAi: string;
    prod: string;
    content: string;
  };
}

export const siteConfig: SiteConfig = {
  siteUrl: '',
  identity: {
    fullName: 'Timur Ismailov',
    displayName: 'Timur Ismailov / Larinum',
    alias: 'Larinum',
    initials: 'TI',
    portrait: {
      src: '',
      alt: {
        ru: 'Тимур Исмаилов, Larinum',
        uz: 'Timur Ismailov, Larinum',
        en: 'Timur Ismailov, Larinum',
      },
      grayscale: false,
    },
    aboutPhoto: {
      src: '',
      alt: {
        ru: 'Тимур Исмаилов за работой',
        uz: 'Timur Ismailov ish jarayonida',
        en: 'Timur Ismailov at work',
      },
    },
  },
  scenes: {
    prod: {
      src: '',
      alt: {
        ru: 'Чёрный ИИ-робот с оранжевой подсветкой, образ проекта Prod',
        uz: 'Toʻq sariq yorugʻlikdagi qora sunʼiy intellekt roboti, Prod loyihasi obrazi',
        en: 'Black AI robot in orange light, the visual of the Prod project',
      },
    },
    youknow: {
      src: '',
      alt: {
        ru: 'Мраморная статуя в тюбетейке и чапане на фоне ночного Регистана, образ проекта Uknow',
        uz: 'Tungi Registon fonida doʻppi va chopondagi marmar haykal, Uknow loyihasi obrazi',
        en: 'Marble statue in a doppi and chapan in front of Registan at night, the visual of the Uknow project',
      },
    },
  },
  contact: {
    mode: 'demo',
    email: '',
    phone: '',
    telegram: 'LarinumMm',
    whatsapp: '',
    formEndpoint: '',
  },
  socials: {
    youtube: '',
    instagram: '',
    tiktok: '',
    telegram: '',
    linkedin: '',
    github: '',
  },
  location: {
    country: 'UZ',
  },
  projectLinks: {
    youknow: 'https://uknow-sooty.vercel.app/',
    uknowAi: 'https://t.me/Uknow_AI',
    prod: '',
    content: '',
  },
};
