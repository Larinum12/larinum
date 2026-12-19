import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const VIEWPORTS = [
  [320, 720],
  [360, 800],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
] as const;

const PAGES = ['/', '/uz/', '/en/'] as const;

/** Collects page errors and console errors for a test. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

async function revealAll(page: Page) {
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-visible')));
}

test.describe('responsive layout', () => {
  for (const [width, height] of VIEWPORTS) {
    for (const path of PAGES) {
      test(`${path} at ${width}x${height}: no horizontal overflow, no errors`, async ({ page }) => {
        const errors = trackErrors(page);
        await page.setViewportSize({ width, height });
        await page.goto(path);
        await revealAll(page);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
        await expect(page.locator('h1')).toBeVisible();
        expect(errors).toEqual([]);
      });
    }
  }
});

test.describe('languages', () => {
  test('each page declares its language and translated title', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.locator('h1')).toHaveText('Довожу идеи до продукта');
    await page.goto('/uz/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uz-Latn');
    await expect(page.locator('h1')).toContainText('Gʻoyalarni');
    await page.goto('/en/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText('I turn ideas into products');
  });

  test('English and Uzbek pages have no Cyrillic in main content and footer', async ({ page }) => {
    for (const path of ['/en/', '/uz/']) {
      await page.goto(path);
      const text = await page.evaluate(
        () => (document.querySelector('main')?.innerText ?? '') + (document.querySelector('footer')?.innerText ?? ''),
      );
      expect(text, path).not.toMatch(/[А-Яа-яЁё]/);
    }
  });

  test('hreflang alternates and x-default are present', async ({ page }) => {
    await page.goto('/en/');
    const langs = await page.locator('link[rel="alternate"][hreflang]').evaluateAll((els) =>
      els.map((e) => e.getAttribute('hreflang')),
    );
    expect(langs.sort()).toEqual(['en', 'ru', 'uz', 'x-default']);
  });

  test('switching language is remembered and used on the next visit', async ({ page }) => {
    await page.goto('/');
    await page.locator('.site-header .lang [data-lang-link="en"]').click();
    await expect(page).toHaveURL(/\/en\/$/);
    expect(await page.evaluate(() => localStorage.getItem('larinum-lang'))).toBe('en');

    // A fresh visit to the root (no referrer) goes to the saved language.
    await page.goto('/');
    await expect(page).toHaveURL(/\/en\/$/);

    // Explicitly choosing Russian from inside the site stays on Russian.
    await page.locator('.site-header .lang [data-lang-link="ru"]').click();
    await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    expect(await page.evaluate(() => localStorage.getItem('larinum-lang'))).toBe('ru');
  });

  test('falls back to the browser language on the first visit', async ({ browser }) => {
    const uzContext = await browser.newContext({ locale: 'uz-UZ' });
    const uzPage = await uzContext.newPage();
    await uzPage.goto('/');
    await expect(uzPage).toHaveURL(/\/uz\/$/);
    await uzContext.close();

    const utmContext = await browser.newContext({ locale: 'uz-UZ' });
    const utmPage = await utmContext.newPage();
    await utmPage.goto('/?utm_source=test#contact');
    await expect(utmPage).toHaveURL(/\/uz\/\?utm_source=test#contact$/);
    await utmContext.close();

    const deContext = await browser.newContext({ locale: 'de-DE' });
    const dePage = await deContext.newPage();
    await dePage.goto('/');
    await expect(dePage.locator('html')).toHaveAttribute('lang', 'ru');
    await deContext.close();
  });

  test('search engine bots are never redirected from the Russian root page', async ({ browser }) => {
    const context = await browser.newContext({
      locale: 'en-US',
      userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page).toHaveURL(/127\.0\.0\.1:4321\/$/);
    await context.close();
  });

  test('direct links to a language page are never redirected', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-US' });
    const page = await context.newPage();
    await page.goto('/uz/');
    await expect(page).toHaveURL(/\/uz\/$/);
    await context.close();
  });
});

test.describe('first screen', () => {
  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    test(`at ${width}x${height} the headline and both calls to action fit the first screen`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      for (const sel of ['h1', '.hero__ctas .btn--primary', '.hero__ctas .btn--ghost']) {
        const box = await page.locator(sel).boundingBox();
        expect(box, sel).not.toBeNull();
        expect(box!.y + box!.height, sel).toBeLessThanOrEqual(height);
      }
    });
  }

  test('the starfield runs and the atmosphere follows the scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/cosmos-ok/);
    await expect(page.locator('html')).toHaveAttribute('data-atmos', 'hero');
    await page.locator('.scene--youknow').scrollIntoViewIfNeeded();
    await page.locator('.scene--youknow .scene__name').scrollIntoViewIfNeeded();
    await expect(page.locator('html')).toHaveAttribute('data-atmos', 'youknow');
    await page.locator('.scene--prod .scene__name').scrollIntoViewIfNeeded();
    await expect(page.locator('html')).toHaveAttribute('data-atmos', 'prod');
  });
});

test.describe('startups', () => {
  test('Prod, Uknow and the content project show honest statuses', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-project]')).toHaveCount(3);
    await expect(page.locator('[data-project="prod"] .badge')).toHaveText('В разработке');
    await expect(page.locator('[data-project="youknow"] .badge')).toHaveText('В разработке');
    await expect(page.locator('[data-project="content"] .badge')).toHaveText('Скоро');
    await expect(page.locator('.badge--live')).toHaveCount(0);
  });

  test('photos, real links and the Prod numbers are in place', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero__photo')).toBeVisible();
    await expect(page.locator('.hero__photo')).toHaveAttribute('alt', 'Тимур Исмаилов в тёмном костюме');
    await expect(page.locator('.scene--youknow .scene__link')).toHaveAttribute('href', 'https://uknow-sooty.vercel.app/');
    await expect(page.locator('.direct a[href="https://t.me/LarinumMm"]')).toHaveCount(1);
    await expect(page.locator('a[href=""]')).toHaveCount(0);
    const stats = page.locator('.stats .stat__value');
    await stats.first().scrollIntoViewIfNeeded();
    await expect(stats).toHaveText(['12', '127', '3']);
    await expect(page.locator('.roadmap__step')).toHaveCount(4);
    await expect(page.locator('.roadmap__step--now')).toHaveCount(1);
    await expect(page.locator('.yk-ai a[href="https://t.me/Uknow_AI"]')).toHaveCount(1);
    for (const img of await page.locator('.robot__art, .yk-frame__img, .frame__img, .seal__img').all()) {
      // Slow zoom and spin animations never settle, so scroll with the DOM instead of waiting for stability.
      await img.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  });

  test('the Uknow AI card leads to the brief with AI training preselected', async ({ page }) => {
    await page.goto('/');
    await page.locator('.yk-ai [data-service="ai"]').click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator('#f-service')).toHaveValue('ai');
  });

  test('Uknow is spelled the new way and the founder photo sits in the Uknow scene', async ({ page }) => {
    for (const path of ['/', '/uz/', '/en/']) {
      await page.goto(path);
      expect(await page.locator('body').innerText()).not.toMatch(/YouKnow/i);
      expect(await page.title()).toContain('Uknow');
    }
    await page.goto('/');
    await expect(page.locator('.scene--youknow .seal__img')).toHaveCount(1);
    await expect(page.locator('#about .seal__img, #about .medallion')).toHaveCount(0);
    await expect(page.locator('.tools__item')).toHaveText(['AI', 'CapCut', 'Figma', 'VS Code', 'Flutter', 'Blender']);
  });

  test('case dialog opens, traps focus, closes with Escape and returns focus', async ({ page }) => {
    await page.goto('/');
    const trigger = page.locator('[data-case-open="case-prod"]');
    await trigger.click();
    const dialog = page.locator('#case-prod');
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const focusInside = await page.evaluate(() => document.getElementById('case-prod')?.contains(document.activeElement));
    expect(focusInside).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('case dialog closes with its close button and by clicking the backdrop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.locator('[data-case-open="case-youknow"]').click();
    const dialog = page.locator('#case-youknow');
    await expect(dialog).toBeVisible();
    await dialog.locator('[data-case-close]').click();
    await expect(dialog).toBeHidden();
    await page.locator('[data-case-open="case-youknow"]').click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(dialog).toBeHidden();
  });

});

test.describe('brief builder', () => {
  test('a service CTA preselects the service in the form', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-service="video"]').click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator('#f-service')).toHaveValue('video');
  });

  test('empty submit shows errors and focuses the first invalid field', async ({ page }) => {
    await page.goto('/#contact');
    await page.locator('[data-brief-submit]').click();
    await expect(page.locator('[data-brief-errors]')).toHaveText('Проверьте отмеченные поля.');
    await expect(page.locator('#f-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#e-name')).toHaveText('Укажите имя');
    await expect(page.locator('#f-name')).toBeFocused();
    await expect(page.locator('#f-description')).toHaveAttribute('aria-invalid', 'true');
    // Fixing a field clears its error while typing.
    await page.locator('#f-name').fill('Азиз');
    await expect(page.locator('#f-name')).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('contact validation follows the chosen method', async ({ page }) => {
    await page.goto('/#contact');
    await page.locator('#f-method').selectOption('email');
    await expect(page.locator('#f-contact')).toHaveAttribute('type', 'email');
    await page.locator('#f-contact').fill('not-an-email');
    await page.locator('[data-brief-submit]').click();
    await expect(page.locator('#e-contact')).toHaveText('Проверьте адрес почты');
  });

  async function fillValid(page: Page) {
    await page.goto('/#contact');
    await page.locator('#f-name').fill('Азиз');
    await page.locator('#f-method').selectOption('telegram');
    await page.locator('#f-contact').fill('@aziz_shop');
    await page.locator('#f-service').selectOption('web');
    await page.locator('#f-description').fill('Нужен лендинг для кофейни с меню и формой заявки.');
    await page.locator('#f-budget').fill('обсудим');
  }

  test('demo mode builds a summary and sends nothing', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET') requests.push(`${r.method()} ${r.url()}`);
    });
    await fillValid(page);
    await page.locator('[data-brief-submit]').click();
    const result = page.locator('[data-brief-result]');
    await expect(result).toBeVisible();
    await expect(page.locator('[data-brief-title]')).toBeFocused();
    await expect(result).toContainText(
      'Тестовая версия: заявка не отправлена. Скопируйте или сохраните бриф и отправьте его после подключения контактов.',
    );
    const preview = page.locator('[data-brief-preview]');
    await expect(preview).toContainText('Имя: Азиз');
    await expect(preview).toContainText('Контакт: Telegram, @aziz_shop');
    await expect(preview).toContainText('Услуга: Сайты и лендинги');
    await expect(page.getByText('Заявка отправлена')).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test('copy puts the brief on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await fillValid(page);
    await page.locator('[data-brief-submit]').click();
    await page.locator('[data-brief-copy]').click();
    await expect(page.locator('[data-brief-status]')).toHaveText('Скопировано');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toContain('Имя: Азиз');
  });

  test('download saves a UTF-8 .txt brief', async ({ page }) => {
    await fillValid(page);
    await page.locator('[data-brief-submit]').click();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-brief-download]').click()]);
    expect(download.suggestedFilename()).toMatch(/^brief-larinum-\d{4}-\d{2}-\d{2}\.txt$/);
    const file = await download.path();
    const content = await readFile(file, 'utf8');
    expect(content.charCodeAt(0)).toBe(0xfeff);
    expect(content).toContain('Имя: Азиз');
  });

  test('edit returns to the form with values kept, new brief clears it', async ({ page }) => {
    await fillValid(page);
    await page.locator('[data-brief-submit]').click();
    await page.locator('[data-brief-edit]').click();
    await expect(page.locator('#f-name')).toHaveValue('Азиз');
    await expect(page.locator('#f-name')).toBeFocused();
    await page.locator('[data-brief-submit]').click();
    await page.locator('[data-brief-reset]').click();
    await expect(page.locator('#f-name')).toHaveValue('');
    await expect(page.locator('#f-service')).toHaveValue('');
  });

  test('English form shows English errors and summary', async ({ page }) => {
    await page.goto('/en/#contact');
    await page.locator('[data-brief-submit]').click();
    await expect(page.locator('#e-name')).toHaveText('Enter your name');
    await page.locator('#f-name').fill('Aziz');
    await page.locator('#f-contact').fill('@aziz_shop');
    await page.locator('#f-service').selectOption('decks');
    await page.locator('#f-description').fill('A pitch deck for a small coffee shop, ten slides.');
    await page.locator('[data-brief-submit]').click();
    await expect(page.locator('[data-brief-preview]')).toContainText('Service: Presentations & documents');
    await expect(page.locator('[data-brief-result]')).toContainText('Test version: your request has not been sent.');
  });
});

test.describe('navigation and links', () => {
  test('mobile menu opens, navigates and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const burger = page.locator('[data-menu-open]');
    await burger.click();
    const menu = page.locator('#menu');
    await expect(menu).toBeVisible();
    await expect(burger).toHaveAttribute('aria-expanded', 'true');
    await menu.getByRole('link', { name: /Услуги/ }).click();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#services$/);
    await expect(page.locator('#services')).toBeInViewport();
  });

  test('mobile menu closes with Escape and returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    const burger = page.locator('[data-menu-open]');
    await burger.click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(burger).toBeFocused();
  });

  test('no placeholder links and every in-page anchor has a target', async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      const result = await page.evaluate(() => {
        const bad: string[] = [];
        for (const a of document.querySelectorAll('a')) {
          const href = a.getAttribute('href');
          if (!href || href === '#' || href.toLowerCase().startsWith('javascript:')) bad.push(a.outerHTML.slice(0, 80));
          if (href && href.startsWith('#') && href.length > 1 && !document.getElementById(href.slice(1))) bad.push(href);
        }
        return bad;
      });
      expect(result, path).toEqual([]);
    }
  });

  test('skip link moves focus to the main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.locator('.skip-link');
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('all images load', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    const broken = await page.evaluate(() =>
      [...document.images].filter((i) => i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
    );
    expect(broken).toEqual([]);
  });

  test('404 page is trilingual and links home', async ({ page }) => {
    const res = await page.goto('/no-such-page/');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Страница не найдена');
    await expect(page.getByText('Page not found')).toBeVisible();
    await expect(page.getByText('Sahifa topilmadi')).toBeVisible();
    await expect(page.locator('a[href="/en/"]')).toBeVisible();
  });

  test('robots.txt is served', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('User-agent: *');
  });
});

test.describe('resilience', () => {
  test('without JavaScript the page is readable and the form cannot submit', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('#services h2')).toBeVisible();
    await expect(page.locator('[data-brief-submit]')).toBeDisabled();
    await expect(page.locator('.form__noscript')).toBeVisible();
    await context.close();
  });

  test('if the page script fails, content still appears and the form stays locked', async ({ page }) => {
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('[data-brief-submit]')).toBeDisabled();
    const firstHidden = page.locator('#faq [data-reveal]').first();
    await expect
      .poll(() => firstHidden.evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 8000 })
      .toBe(1);
  });

  test('looping animations can be paused and the choice is remembered', async ({ page }) => {
    await page.goto('/');
    const toggle = page.locator('[data-motion-toggle]');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.cosmos__nebula').first()).toHaveCSS('animation-play-state', 'paused');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/motion-paused/);
    await expect(page.locator('[data-motion-toggle]')).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('accessibility (axe)', () => {
  // Reduced motion: no reveal transitions mid-flight, so contrast is measured on final colours.
  test.use({ reducedMotion: 'reduce' });

  for (const path of PAGES) {
    test(`${path} has no serious accessibility violations`, async ({ page }) => {
      await page.goto(path);
      await revealAll(page);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`),
      ).toEqual([]);
    });
  }

  test('open case dialog has no serious violations', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-case-open="case-prod"]').click();
    const results = await new AxeBuilder({ page }).include('#case-prod').analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => v.id)).toEqual([]);
  });
});
