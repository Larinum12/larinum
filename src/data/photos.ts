/**
 * Photos and scene art supplied by Timur (generated in ChatGPT, approved 19.12.2026).
 * Bundled through astro:assets, so every photo gets responsive webp versions.
 * To replace one, put a new file with the same name into src/assets/photos/.
 */
import heroPortrait from '../assets/photos/hero-portrait.png';
import aboutDesk from '../assets/photos/about-desk.jpg';
import larinumUz from '../assets/photos/larinum-uz.webp';
import prodRobot from '../assets/photos/prod-robot.webp';
import uknowStatue from '../assets/photos/uknow-statue.webp';
import avatar from '../assets/photos/avatar.webp';
import type { Locale } from '../config/site';

type Photo = { src: ImageMetadata; alt: Record<Locale, string> };

export const photos = {
  /** Cut-out portrait in a dark suit with turquoise and violet rim light (first screen). */
  hero: {
    src: heroPortrait,
    alt: {
      ru: 'Тимур Исмаилов в тёмном костюме',
      uz: 'Timur Ismailov toʻq rangli kostyumda',
      en: 'Timur Ismailov in a dark suit',
    },
  },
  /** Working at a laptop at night, starry sky in the window (About). */
  desk: {
    src: aboutDesk,
    alt: {
      ru: 'Тимур Исмаилов работает за ноутбуком ночью, за окном звёздное небо',
      uz: 'Timur Ismailov tunda noutbukda ishlamoqda, derazadan yulduzli osmon koʻrinadi',
      en: 'Timur Ismailov working on a laptop at night, a starry sky outside the window',
    },
  },
  /** Portrait in a doppi and chapan against a golden circle (founder of Uknow, in the Uknow scene). */
  roots: {
    src: larinumUz,
    alt: {
      ru: 'Тимур Исмаилов, основатель Uknow, в тюбетейке и чапане на фоне золотого круга',
      uz: 'Uknow asoschisi Timur Ismailov doʻppi va choponda, oltin doira fonida',
      en: 'Timur Ismailov, founder of Uknow, in a doppi and chapan against a golden circle',
    },
  },
  /** Obsidian robot with an orange visor, cut out (Prod scene). */
  robot: {
    src: prodRobot,
    alt: {
      ru: 'Чёрный ИИ-робот с оранжевой подсветкой, образ проекта Prod',
      uz: 'Toʻq sariq yorugʻlikdagi qora sunʼiy intellekt roboti, Prod loyihasi obrazi',
      en: 'Black AI robot with orange light, the visual of the Prod project',
    },
  },
  /** Marble statue in a doppi and chapan in front of Registan at night, with extra night sky above the head (Uknow scene). */
  registan: {
    src: uknowStatue,
    alt: {
      ru: 'Мраморная статуя в тюбетейке и чапане на фоне ночного Регистана, образ проекта Uknow',
      uz: 'Tungi Registon fonida doʻppi va chopondagi marmar haykal, Uknow loyihasi obrazi',
      en: 'Marble statue in a doppi and chapan in front of Registan at night, the visual of the Uknow project',
    },
  },
  /** Small round face photo next to the name in the header, menu and footer (Timur's own photo, sent 19.12; replaces the TI monogram). */
  avatar: {
    src: avatar,
    alt: {
      ru: 'Тимур Исмаилов',
      uz: 'Timur Ismailov',
      en: 'Timur Ismailov',
    },
  },
} satisfies Record<string, Photo>;
