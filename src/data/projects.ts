/**
 * Portfolio: one entry per project. Texts live in the dictionaries (work.items.<id>).
 *
 * To add a new project or client case study:
 *   1. Put screenshots into src/assets/projects/ (real screenshots only, label mockups as mockups).
 *   2. Add an entry below with a unique id, category, status and images.
 *   3. Add texts under work.items.<id> in ru.ts, uz.ts and en.ts (TypeScript will remind you).
 *   4. If the project has a public URL, add it to siteConfig.projectLinks or the `link` field.
 *
 * Status must be honest: 'live' only when it is really launched and the URL opens.
 */
import type { ImageMetadata } from 'astro';
import prodDashboard from '../assets/projects/prod-dashboard.png';
import prodFocusMobile from '../assets/projects/prod-focus-mobile.png';
import uknowLanding from '../assets/projects/uknow-landing.jpg';
import uknowLandingMobile from '../assets/projects/uknow-landing-mobile.jpg';
import { siteConfig } from '../config/site';

export type ProjectStatus = 'live' | 'development' | 'concept' | 'soon';
export type ProjectCategory = 'product' | 'education' | 'content';
export type ProjectId = 'prod' | 'youknow' | 'content';

export interface ProjectImage {
  src: ImageMetadata;
  /** Alt text key-free: a short neutral description per locale. */
  alt: { ru: string; uz: string; en: string };
}

export interface Project {
  id: ProjectId;
  category: ProjectCategory;
  status: ProjectStatus;
  /** Which caption explains the images: real app screens or a landing screenshot. */
  imageNote: 'shotsNote' | 'landingNote' | null;
  desktop?: ProjectImage;
  mobile?: ProjectImage;
  link: string;
  featured: boolean;
}

export const projects: Project[] = [
  {
    id: 'prod',
    category: 'product',
    status: 'development',
    imageNote: 'shotsNote',
    desktop: {
      src: prodDashboard,
      alt: {
        ru: 'Главный экран Prod: фокус-таймер, прогресс, задачи на сегодня и привычки',
        uz: 'Prod bosh ekrani: fokus-taymer, progress, bugungi vazifalar va odatlar',
        en: 'Prod home screen: focus timer, progress, today’s tasks and habits',
      },
    },
    mobile: {
      src: prodFocusMobile,
      alt: {
        ru: 'Экран Focus в мобильной версии Prod с таймером на 25 минут',
        uz: 'Prod mobil versiyasidagi Focus ekrani, 25 daqiqalik taymer',
        en: 'Focus screen in the Prod mobile version with a 25-minute timer',
      },
    },
    link: siteConfig.projectLinks.prod,
    featured: true,
  },
  {
    id: 'youknow',
    category: 'education',
    status: 'development',
    imageNote: 'landingNote',
    desktop: {
      src: uknowLanding,
      alt: {
        ru: 'Первый экран лендинга Uknow: заголовок «Знать больше. Думать глубже. Создавать своё» и мраморный философ в чапане на фоне золотой буквы U',
        uz: 'Uknow lendingining birinchi ekrani: «Koʻproq bil. Chuqurroq oʻyla. Oʻzingnikini yarat» sarlavhasi va oltin U harfi fonida chopon kiygan marmar faylasuf',
        en: 'Uknow landing page hero: the headline “Know more. Think deeper. Create your own.” and a marble philosopher in a chapan in front of a golden letter U',
      },
    },
    mobile: {
      src: uknowLandingMobile,
      alt: {
        ru: 'Мобильная версия лендинга Uknow',
        uz: 'Uknow lendingining mobil versiyasi',
        en: 'Mobile version of the Uknow landing page',
      },
    },
    link: siteConfig.projectLinks.youknow,
    featured: false,
  },
  {
    id: 'content',
    category: 'content',
    status: 'soon',
    imageNote: null,
    link: siteConfig.projectLinks.content,
    featured: false,
  },
];
