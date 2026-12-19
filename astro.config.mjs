// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { siteConfig } from './src/config/site.ts';

/**
 * Public site URL. Needed for canonical links, hreflang, Open Graph URLs and the sitemap.
 * Order: SITE_URL env var -> siteConfig.siteUrl (src/config/site.ts) -> URL (Netlify sets it during a build)
 * -> VERCEL_PROJECT_PRODUCTION_URL (Vercel sets the production domain, without https://, during every build).
 * Without a URL the site still builds: canonical and sitemap are skipped, hreflang links stay relative.
 */
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '';
const site = process.env.SITE_URL || siteConfig.siteUrl.trim() || process.env.URL || vercelUrl || undefined;

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: site
    ? [
        sitemap({
          filter: (page) => !page.includes('/404'),
          i18n: {
            defaultLocale: 'ru',
            locales: { ru: 'ru', uz: 'uz', en: 'en' },
          },
        }),
      ]
    : [],
  devToolbar: { enabled: false },
});
