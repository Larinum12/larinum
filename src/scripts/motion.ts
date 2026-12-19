/**
 * Small interactions on top of the content. Each one is optional:
 * without JS, with reduced motion or with motion paused, the page stays complete and still.
 *  - cursor spotlight on [data-spot] cards
 *  - hero depth: layers with [data-depth] drift at different speeds while scrolling
 *  - manifesto: words light up one by one as the block scrolls through the screen
 *  - process: the timeline line fills as it scrolls through the screen
 *  - numbers with [data-count] count up once when they come into view
 */

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const root = document.documentElement;
const paused = () => root.classList.contains('motion-paused');

function initSpotlight(): void {
  if (!finePointer) return;
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-spot]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
      el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
    },
    { passive: true },
  );
}

function initScrollEffects(): void {
  const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-depth]'));
  const manifesto = document.querySelector<HTMLElement>('[data-manifesto]');
  const timeline = document.querySelector<HTMLElement>('[data-timeline]');
  if (manifesto) root.classList.add('manifesto-ok');
  if (!layers.length && !manifesto && !timeline) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;
    if (!reduce && !paused() && y < vh * 1.4) {
      for (const el of layers) {
        const k = Number(el.dataset.depth || 0);
        el.style.transform = `translate3d(0, ${(y * k).toFixed(1)}px, 0)`;
      }
    } else if (paused() || reduce) {
      for (const el of layers) el.style.transform = '';
    }
    if (manifesto) {
      const r = manifesto.getBoundingClientRect();
      // 0 when the block enters the lower part of the screen, 1 when it reaches the upper third.
      const p = Math.min(1, Math.max(0, (vh * 0.88 - r.top) / (r.height * 0.9 + vh * 0.3)));
      manifesto.style.setProperty('--p', p.toFixed(3));
    }
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const f = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.25)));
      timeline.style.setProperty('--fill', f.toFixed(3));
    }
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  new MutationObserver(onScroll).observe(root, { attributes: true, attributeFilter: ['class'] });
  update();
}

/** SVG (SMIL) orbits cannot be paused from CSS: follow the pause button and reduced motion here. */
function initSvgMotion(): void {
  const svgs = Array.from(document.querySelectorAll<SVGSVGElement>('svg[data-smil]'));
  if (!svgs.length) return;
  const sync = () => {
    const stop = reduce || paused();
    svgs.forEach((svg) => (stop ? svg.pauseAnimations() : svg.unpauseAnimations()));
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  sync();
}

/** Counts a number up from zero the first time it comes into view (the final value is in the HTML). */
function initCounters(): void {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-count]'));
  if (!items.length || reduce || !('IntersectionObserver' in window)) return;
  const run = (el: HTMLElement) => {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target) || target < 2 || paused()) return;
    const start = performance.now();
    const duration = 1400;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        run(entry.target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  items.forEach((el) => io.observe(el));
}

for (const feature of [initSpotlight, initScrollEffects, initSvgMotion, initCounters]) {
  try {
    feature();
  } catch (error) {
    console.error(error);
  }
}
