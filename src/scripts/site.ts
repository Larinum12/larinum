/**
 * Page behaviour: sticky header, mobile drawer, language memory, reveal on scroll,
 * active nav link, portfolio filters, case dialogs, portrait fallback, service preselect.
 * Everything degrades gracefully: without JS the page is fully readable and links work.
 */

const LANG_KEY = 'larinum-lang';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function $all<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

/* ---------- Header state ---------- */
function initHeader(): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/* ---------- Language memory ---------- */
function initLanguage(): void {
  $all<HTMLAnchorElement>('[data-lang-link]').forEach((link) => {
    link.addEventListener('click', () => {
      try {
        localStorage.setItem(LANG_KEY, link.dataset.langLink ?? 'ru');
      } catch {
        /* storage may be disabled: the switch still works as a plain link */
      }
    });
  });
  // A direct visit to a language page also counts as a choice only after an explicit click,
  // so we do not write anything here.
}

/* ---------- Dialog helpers (drawer + cases) ---------- */
/** Dialogs closed by an in-page link: focus goes to the target section, not back to the trigger. */
const skipFocusReturn = new WeakSet<HTMLDialogElement>();

function openDialog(dialog: HTMLDialogElement, trigger?: HTMLElement | null): void {
  if (dialog.open) return;
  dialog.showModal();
  if (trigger) {
    trigger.setAttribute('aria-expanded', 'true');
    dialog.addEventListener(
      'close',
      () => {
        trigger.setAttribute('aria-expanded', 'false');
        if (skipFocusReturn.has(dialog)) {
          skipFocusReturn.delete(dialog);
          return;
        }
        // Return focus to the element that opened the dialog.
        if (document.contains(trigger)) trigger.focus({ preventScroll: true });
      },
      { once: true },
    );
  }
}

function closeOnBackdrop(dialog: HTMLDialogElement): void {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

/** Close the dialog, then scroll to the in-page target after the page is unlocked. */
function closeAndGo(dialog: HTMLDialogElement, link: HTMLAnchorElement, event: Event): void {
  const hash = link.hash;
  const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (!target) {
    dialog.close();
    return;
  }
  event.preventDefault();
  // Some browsers fire "close" as a later task; the flag stops it from stealing focus back.
  skipFocusReturn.add(dialog);
  dialog.close();
  requestAnimationFrame(() => {
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    history.pushState(null, '', hash);
    focusSection(target);
  });
}

function focusSection(target: HTMLElement): void {
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

function initDrawer(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-menu]');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!dialog || !openBtn) return;
  openBtn.addEventListener('click', () => openDialog(dialog, openBtn));
  dialog.querySelector('[data-menu-close]')?.addEventListener('click', () => dialog.close());
  closeOnBackdrop(dialog);
  $all<HTMLAnchorElement>('[data-menu-link]', dialog).forEach((link) =>
    link.addEventListener('click', (e) => closeAndGo(dialog, link, e)),
  );
  // If the viewport grows past the breakpoint while the drawer is open, close it.
  const mq = window.matchMedia('(min-width: 1180px)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', (e) => {
      if (e.matches && dialog.open) dialog.close();
    });
  }
}

function initCases(): void {
  $all<HTMLButtonElement>('[data-case-open]').forEach((btn) => {
    const dialog = document.getElementById(btn.dataset.caseOpen ?? '') as HTMLDialogElement | null;
    if (!dialog) return;
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => openDialog(dialog, btn));
  });
  $all<HTMLDialogElement>('[data-case]').forEach((dialog) => {
    dialog.querySelector('[data-case-close]')?.addEventListener('click', () => dialog.close());
    closeOnBackdrop(dialog);
    $all<HTMLAnchorElement>('[data-case-cta]', dialog).forEach((link) =>
      link.addEventListener('click', (e) => closeAndGo(dialog, link, e)),
    );
  });
}

/* ---------- Portfolio filters ---------- */
function initFilters(): void {
  const buttons = $all<HTMLButtonElement>('[data-filter]');
  const cards = $all<HTMLElement>('[data-project]');
  const counter = document.querySelector<HTMLElement>('[data-work-count]');
  if (!buttons.length || !cards.length) return;

  const apply = (filter: string) => {
    let shown = 0;
    cards.forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.hidden = !match;
      if (match) {
        shown += 1;
        card.classList.add('is-visible');
      }
    });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    if (counter) {
      const template = counter.dataset.template ?? '{n}';
      counter.textContent = template.replace('{n}', String(shown));
    }
  };

  buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.filter ?? 'all')));
}

/* ---------- Reveal on scroll ---------- */
function initReveal(): void {
  const items = $all('[data-reveal]');
  // Tells the CSS failsafe that the script is alive (see "reveal-failsafe" in global.css).
  document.documentElement.classList.add('reveal-ok');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  items.forEach((el) => io.observe(el));
  // Safety net: never leave content invisible (e.g. printing, odd browsers, anchor jumps).
  window.setTimeout(() => items.forEach((el) => el.classList.add('is-visible')), 4000);
}

/* ---------- Active nav link ---------- */
function initActiveNav(): void {
  const links = $all<HTMLAnchorElement>('[data-nav-link]');
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((l) => [l.dataset.navLink ?? '', l]));
  const sections = Array.from(byId.keys())
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);

  const visible = new Map<string, number>();
  const setActive = () => {
    let best = '';
    let bestRatio = 0;
    for (const [id, ratio] of visible) {
      if (ratio > bestRatio) {
        bestRatio = ratio;
        best = id;
      }
    }
    links.forEach((l) => {
      if (l.dataset.navLink === best) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const id = (e.target as HTMLElement).id;
        if (e.isIntersecting) visible.set(id, e.intersectionRatio);
        else visible.delete(id);
      });
      setActive();
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01, 0.25, 0.5, 1] },
  );
  sections.forEach((s) => io.observe(s));
}

/* ---------- Portrait fallback ---------- */
function initPortrait(): void {
  const img = document.querySelector<HTMLImageElement>('[data-portrait-img]');
  if (!img) return;
  const placeholder = document.querySelector<HTMLElement>('[data-portrait-placeholder]');
  const fail = () => {
    img.hidden = true;
    if (placeholder) {
      // Keep the description of the missing photo for screen readers.
      placeholder.removeAttribute('aria-hidden');
      placeholder.setAttribute('role', 'img');
      placeholder.setAttribute('aria-label', img.alt);
    }
  };
  if (img.complete && img.naturalWidth === 0) fail();
  else img.addEventListener('error', fail, { once: true });
}

/* ---------- Service preselect ---------- */
function initServiceLinks(): void {
  $all<HTMLAnchorElement>('[data-service]').forEach((link) => {
    link.addEventListener('click', () => {
      const select = document.querySelector<HTMLSelectElement>('#f-service');
      const value = link.dataset.service ?? '';
      if (!select || !Array.from(select.options).some((o) => o.value === value)) return;
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}

/* ---------- Pause looping animations (WCAG 2.2.2) ---------- */
const MOTION_KEY = 'larinum-motion';

function initMotionToggle(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
  if (!btn) return;
  const root = document.documentElement;
  const apply = (paused: boolean) => {
    root.classList.toggle('motion-paused', paused);
    btn.setAttribute('aria-pressed', String(paused));
  };
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(MOTION_KEY);
  } catch {
    /* storage disabled */
  }
  apply(stored === 'paused');
  btn.addEventListener('click', () => {
    const paused = !root.classList.contains('motion-paused');
    apply(paused);
    try {
      localStorage.setItem(MOTION_KEY, paused ? 'paused' : 'running');
    } catch {
      /* storage disabled */
    }
  });
}

// One failing feature must not take the others (or the brief builder) down with it.
const features: Array<() => void> = [
  initReveal,
  initHeader,
  initLanguage,
  initDrawer,
  initCases,
  initFilters,
  initActiveNav,
  initPortrait,
  initServiceLinks,
  initMotionToggle,
];
for (const feature of features) {
  try {
    feature();
  } catch (error) {
    console.error(error);
  }
}
