/**
 * Living deep space behind the whole page. Layers, back to front:
 *
 *  1. Gas: a GPU nebula (nebula.ts). Black sky, a few clouds with filaments, hot cores
 *     and dust lanes. Its colours follow the section in the middle of the screen
 *     ([data-atmos]). Without WebGL the CSS nebulae stay as the fallback.
 *  2. Deep field: hundreds of faint stars that barely move (scroll and cursor parallax).
 *  3. Beacons: a few bright stars with diffraction spikes.
 *  4. The flight: stars in 3D that drift towards the viewer and rush past while the
 *     page scrolls; fast scrolling stretches them into streaks.
 *  5. A rare shooting star.
 *
 * Costs: the gas renders at a fraction of the screen resolution and lowers it when
 * frames get slow; touch screens run at 30 fps with fewer stars; everything stops
 * when the tab is hidden or motion is paused; with prefers-reduced-motion one still
 * frame is drawn and nothing moves.
 */
import { createGas, type Gas, type RGB3 } from './nebula';

type RGB = [number, number, number];

interface Atmos {
  star: RGB;
  a: RGB3;
  b: RGB3;
  c: RGB3;
  density: number;
  /** The section's own cloud: x, y (screen heights from the centre, y up) and strength. */
  anchor: RGB3;
}

const hex = (h: string): RGB3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

/** Per-section light. The manifesto ("void") stays the darkest on purpose, the abyss between scenes, with one faint cloud. */
const ATMOS: Record<string, Atmos> = {
  hero: { star: [176, 200, 255], a: hex('#2747d9'), b: hex('#3a138f'), c: hex('#8fc4ff'), density: 0.8, anchor: [-0.62, 0.22, 0.85] },
  void: { star: [196, 190, 255], a: hex('#18206e'), b: hex('#1e0a38'), c: hex('#7a6cf0'), density: 0.45, anchor: [0.72, -0.3, 0.7] },
  prod: { star: [255, 210, 150], a: hex('#ff7410'), b: hex('#cc2c00'), c: hex('#eaff5c'), density: 1, anchor: [0.42, 0.08, 1] },
  youknow: { star: [255, 226, 168], a: hex('#1a3fb8'), b: hex('#081650'), c: hex('#8fb2ff'), density: 0.82, anchor: [0.55, 0.3, 0.6] },
  services: { star: [168, 196, 255], a: hex('#1d4fd6'), b: hex('#15106b'), c: hex('#52d6f2'), density: 0.8, anchor: [0.7, 0.32, 0.95] },
  about: { star: [226, 176, 255], a: hex('#8d1ff5'), b: hex('#350c9e'), c: hex('#ff4fd8'), density: 0.95, anchor: [-0.5, 0.05, 0.95] },
  contact: { star: [156, 236, 255], a: hex('#0b7d8c'), b: hex('#2a1380'), c: hex('#7ff0ff'), density: 0.7, anchor: [-0.4, 0.15, 0.9] },
};
const WHITE: RGB = [240, 242, 255];

interface FieldStar {
  x: number;
  y: number;
  /** Parallax depth: 0 = infinitely far. */
  z: number;
  r: number;
  a: number;
  speed: number;
  phase: number;
  tinted: boolean;
  glow: boolean;
}

interface Beacon {
  x: number;
  y: number;
  size: number;
  phase: number;
  tinted: boolean;
}

interface FlyStar {
  x: number;
  y: number;
  z: number;
  a: number;
  px: number;
  py: number;
  seen: boolean;
  tinted: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

const rgba = (c: RGB | number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/** A soft star with a thin cross glint. */
function makeGlow(color: RGB): HTMLCanvasElement {
  const s = document.createElement('canvas');
  s.width = s.height = 64;
  const g = s.getContext('2d');
  if (!g) return s;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, rgba(color, 1));
  grd.addColorStop(0.12, rgba(color, 0.6));
  grd.addColorStop(0.35, rgba(color, 0.14));
  grd.addColorStop(1, rgba(color, 0));
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  g.globalCompositeOperation = 'lighter';
  const line = g.createLinearGradient(0, 32, 64, 32);
  line.addColorStop(0, rgba(color, 0));
  line.addColorStop(0.5, rgba(color, 0.55));
  line.addColorStop(1, rgba(color, 0));
  g.fillStyle = line;
  g.fillRect(0, 31.4, 64, 1.2);
  return s;
}

/** A bright star with long diffraction spikes, the way a big telescope sees it. */
function makeBeacon(color: RGB): HTMLCanvasElement {
  const S = 160;
  const c = S / 2;
  const s = document.createElement('canvas');
  s.width = s.height = S;
  const g = s.getContext('2d');
  if (!g) return s;
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(c, c, 0, c, c, c * 0.55);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.05, rgba(color, 0.95));
  halo.addColorStop(0.18, rgba(color, 0.22));
  halo.addColorStop(1, rgba(color, 0));
  g.fillStyle = halo;
  g.fillRect(0, 0, S, S);
  const spike = (angle: number, length: number, width: number, alpha: number) => {
    g.save();
    g.translate(c, c);
    g.rotate(angle);
    const grd = g.createLinearGradient(-length, 0, length, 0);
    grd.addColorStop(0, rgba(color, 0));
    grd.addColorStop(0.5, rgba([255, 255, 255], alpha));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(-length, -width / 2, length * 2, width);
    g.restore();
  };
  spike(0, c, 1.1, 0.6);
  spike(Math.PI / 2, c, 1.1, 0.6);
  return s;
}

export function initCosmos(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-cosmos]');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const nebulae = Array.from(document.querySelectorAll<HTMLElement>('[data-nebula]'));

  const gasCanvas = document.querySelector<HTMLCanvasElement>('[data-cosmos-gas]');
  let gas: Gas | null = null;
  // The GPU gas starts only after the page has loaded and gone quiet: creating a WebGL
  // context and compiling the shader would otherwise block the first seconds on a phone.
  // Until then (and on devices without a GPU) the CSS nebulae are the sky.
  const startGas = () => {
    if (!gasCanvas) return;
    try {
      gas = createGas(gasCanvas, coarse, () => {
        root.classList.add('gas-ok');
        if (!running) drawStill();
      });
    } catch {
      gas = null;
    }
  };
  const idle = () => ('requestIdleCallback' in window ? window.requestIdleCallback(startGas, { timeout: 3000 }) : setTimeout(startGas, 800));
  if (document.readyState === 'complete') setTimeout(idle, 1500);
  else window.addEventListener('load', () => setTimeout(idle, 1500), { once: true });

  let W = 0;
  let H = 0;
  let field: FieldStar[] = [];
  let beacons: Beacon[] = [];
  let flight: FlyStar[] = [];
  let meteor: Meteor | null = null;
  let nextMeteor = performance.now() + 4000 + Math.random() * 6000;

  let scrollY = window.scrollY;
  let lastScroll = scrollY;
  let velocity = 0;
  let mx = 0;
  let my = 0;
  let tmx = 0;
  let tmy = 0;
  let lastInput = 0;

  let target: Atmos = ATMOS.hero;
  const cur = {
    star: [...ATMOS.hero.star] as RGB,
    a: [...ATMOS.hero.a] as RGB3,
    b: [...ATMOS.hero.b] as RGB3,
    c: [...ATMOS.hero.c] as RGB3,
    density: ATMOS.hero.density,
    anchor: [...ATMOS.hero.anchor] as RGB3,
  };
  let spriteTint: RGB = [...cur.star];
  const whiteGlow = makeGlow(WHITE);
  let tintGlow = makeGlow(cur.star);
  const whiteBeacon = makeBeacon(WHITE);
  let tintBeacon = makeBeacon(cur.star);

  let running = false;
  let raf = 0;
  let last = 0;
  let gasLast = 0;
  const start0 = performance.now();
  let slowFrames = 0;

  const isPaused = () => reduce || document.hidden || root.classList.contains('motion-paused');
  const rand = (a: number, b: number) => a + Math.random() * (b - a);

  function respawn(s: FlyStar, forward: boolean): void {
    s.x = rand(-1.35, 1.35);
    s.y = rand(-1.35, 1.35);
    s.z = forward ? rand(0.92, 1) : rand(0.06, 0.25);
    s.a = rand(0.45, 1);
    s.seen = false;
    s.tinted = Math.random() < 0.3;
  }

  function seed(): void {
    const area = W * H;
    const fieldCount = Math.max(160, Math.min(coarse ? 340 : 900, Math.round(area / (coarse ? 4600 : 2500))));
    field = [];
    for (let i = 0; i < fieldCount; i++) {
      const roll = Math.random();
      const z = roll < 0.7 ? rand(0.01, 0.05) : roll < 0.93 ? rand(0.06, 0.12) : rand(0.14, 0.22);
      let x = Math.random() * W;
      let y = Math.random() * H;
      // A third of the faint stars crowd into a diagonal band: a hint of the galaxy plane.
      if (z < 0.05 && Math.random() < 0.34) {
        const t = Math.random();
        const spread = (Math.random() + Math.random() + Math.random() - 1.5) * H * 0.14;
        x = t * W;
        y = H * 0.88 - t * H * 0.72 + spread;
      }
      field.push({
        x,
        y,
        z,
        r: z < 0.05 ? rand(0.3, 0.75) : z < 0.12 ? rand(0.55, 1.05) : rand(0.9, 1.6),
        a: rand(0.25, 0.9),
        speed: rand(0.4, 1.8),
        phase: Math.random() * Math.PI * 2,
        tinted: Math.random() < 0.3,
        glow: z > 0.14 && Math.random() < 0.5,
      });
    }
    beacons = [];
    const beaconCount = coarse ? 2 : 4;
    for (let i = 0; i < beaconCount; i++) {
      beacons.push({ x: Math.random() * W, y: Math.random() * H, size: rand(26, 58), phase: Math.random() * 6.28, tinted: i % 2 === 0 });
    }
    flight = [];
    const flyCount = coarse ? 120 : 240;
    for (let i = 0; i < flyCount; i++) {
      const s: FlyStar = { x: 0, y: 0, z: 1, a: 1, px: 0, py: 0, seen: false, tinted: false };
      respawn(s, true);
      s.z = rand(0.08, 1);
      flight.push(s);
    }
  }

  function resize(force = false): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Mobile browsers change the height while the address bar slides: do not reseed for that.
    const reseed = force || Math.abs(w - W) > 40 || Math.abs(h - H) > 160 || !field.length;
    W = w;
    H = h;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas!.width = Math.round(W * dpr);
    canvas!.height = Math.round(H * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    gas?.resize();
    if (reseed) seed();
  }

  function drawField(t: number, moving: boolean): void {
    const c = ctx!;
    const sy = scrollY;
    for (const pass of [false, true]) {
      const col = pass ? cur.star : WHITE;
      c.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
      for (const s of field) {
        if (s.tinted !== pass) continue;
        // Near stars drift faster than far ones, so the field has depth even when nothing moves.
        let x = s.x + mx * s.z * 120 + t * s.z * 0.03;
        let y = s.y - sy * s.z * 0.5 + my * s.z * 90 - t * s.z * 0.008;
        x = ((x % W) + W) % W;
        y = ((y % H) + H) % H;
        const tw = moving ? 0.6 + 0.4 * Math.sin(t * 0.001 * s.speed + s.phase) : 0.85;
        const alpha = s.a * tw;
        if (s.glow) {
          c.globalAlpha = alpha * 0.8;
          const size = s.r * 12;
          c.drawImage(pass ? tintGlow : whiteGlow, x - size / 2, y - size / 2, size, size);
        }
        c.globalAlpha = alpha;
        c.fillRect(x - s.r, y - s.r, s.r * 2, s.r * 2);
      }
    }
    // Beacons: a handful of bright stars with spikes; they breathe slowly.
    for (const b of beacons) {
      let x = b.x + mx * 18;
      let y = b.y - sy * 0.09 + my * 14;
      x = ((x % W) + W) % W;
      y = ((y % H) + H) % H;
      const breathe = moving ? 0.72 + 0.28 * Math.sin(t * 0.0006 + b.phase) : 0.9;
      c.globalAlpha = breathe;
      const size = b.size * (0.86 + 0.14 * breathe);
      c.drawImage(b.tinted ? tintBeacon : whiteBeacon, x - size / 2, y - size / 2, size, size);
    }
    c.globalAlpha = 1;
  }

  function drawFlight(dt: number, moving: boolean): void {
    const c = ctx!;
    const fov = Math.max(W, H) * 0.5;
    const cx = W / 2 + mx * W * 0.04;
    const cy = H / 2 + my * H * 0.04;
    // Drift forward on its own; scrolling down flies faster, scrolling up flies back.
    const speed = moving ? 0.034 + Math.max(-0.35, Math.min(0.9, velocity * 0.00016)) : 0;
    const streak = Math.abs(speed) > 0.1;
    c.lineCap = 'round';
    for (const s of flight) {
      s.z -= speed * dt;
      if (s.z < 0.04 || s.z > 1.02) respawn(s, speed >= 0);
      const sx = cx + (s.x / s.z) * fov;
      const sy = cy + (s.y / s.z) * fov;
      if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) {
        respawn(s, speed >= 0);
        continue;
      }
      const near = 1 - s.z;
      const r = 0.3 + near * near * near * 2.4;
      const alpha = Math.min(1, near * 1.7) * s.a;
      const col = s.tinted ? cur.star : WHITE;
      if (streak && s.seen && near > 0.25) {
        // A streak grows with speed and nearness, glows where the star is and fades into its tail.
        let dx = sx - s.px;
        let dy = sy - s.py;
        const len = Math.hypot(dx, dy);
        const max = 30 + near * 110;
        if (len > max) {
          dx = (dx / len) * max;
          dy = (dy / len) * max;
        }
        const g = c.createLinearGradient(sx - dx * 1.6, sy - dy * 1.6, sx, sy);
        g.addColorStop(0, rgba(col, 0));
        g.addColorStop(1, rgba(col, alpha));
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = g;
        c.lineWidth = Math.max(0.5, r * (0.8 + near));
        c.beginPath();
        c.moveTo(sx - dx * 1.6, sy - dy * 1.6);
        c.lineTo(sx, sy);
        c.stroke();
        c.globalCompositeOperation = 'source-over';
      } else {
        c.fillStyle = rgba(col, alpha);
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fill();
      }
      s.px = sx;
      s.py = sy;
      s.seen = true;
    }
  }

  function drawMeteor(dt: number, t: number): void {
    if (!meteor && t > nextMeteor) {
      const fromLeft = Math.random() < 0.5;
      const speed = 950 + Math.random() * 550;
      const angle = (fromLeft ? 0.2 : Math.PI - 0.2) + (Math.random() - 0.5) * 0.3;
      meteor = {
        x: fromLeft ? W * rand(0.05, 0.5) : W * rand(0.5, 0.95),
        y: H * Math.random() * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.abs(Math.sin(angle)) * speed + 120,
        age: 0,
        life: rand(0.8, 1.4),
      };
    }
    if (!meteor) return;
    meteor.age += dt;
    meteor.x += meteor.vx * dt;
    meteor.y += meteor.vy * dt;
    const k = meteor.age / meteor.life;
    if (k >= 1) {
      meteor = null;
      nextMeteor = t + 7000 + Math.random() * 12000;
      return;
    }
    const fade = Math.sin(Math.PI * k);
    const x2 = meteor.x - meteor.vx * 0.18;
    const y2 = meteor.y - meteor.vy * 0.18;
    const c = ctx!;
    const grd = c.createLinearGradient(meteor.x, meteor.y, x2, y2);
    grd.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
    grd.addColorStop(0.25, rgba(cur.star, 0.5 * fade));
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    c.strokeStyle = grd;
    c.lineWidth = 1.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(meteor.x, meteor.y);
    c.lineTo(x2, y2);
    c.stroke();
  }

  /** Eases the current light towards the section's light; k is 0..1 per frame. */
  function stepAtmos(k: number): void {
    const mix = (from: number[], to: readonly number[]) => {
      for (let i = 0; i < 3; i++) from[i] += (to[i] - from[i]) * k;
    };
    mix(cur.star, target.star);
    mix(cur.a, target.a);
    mix(cur.b, target.b);
    mix(cur.c, target.c);
    cur.density += (target.density - cur.density) * k;
    mix(cur.anchor, target.anchor);
    const drift = Math.abs(cur.star[0] - spriteTint[0]) + Math.abs(cur.star[1] - spriteTint[1]) + Math.abs(cur.star[2] - spriteTint[2]);
    if (drift > 6) {
      tintGlow = makeGlow(cur.star);
      tintBeacon = makeBeacon(cur.star);
      spriteTint = [...cur.star];
    }
  }

  function drawGas(t: number): void {
    if (!gas || !gas.ready) return;
    gas.draw({
      time: (t - start0) / 1000,
      travel: scrollY / Math.max(1, H),
      mx,
      my,
      a: cur.a,
      b: cur.b,
      c: cur.c,
      density: cur.density,
      // On narrow screens the side clouds move in so they stay on screen.
      anchor: [cur.anchor[0] * Math.min(1, W / H / 1.7), cur.anchor[1], cur.anchor[2]],
    });
  }

  function frame(t: number): void {
    raf = requestAnimationFrame(frame);
    // Touch devices: 30 fps is plenty for a background and saves battery.
    if (coarse && t - last < 30) return;
    const rawDt = (t - last) / 1000 || 0.016;
    const dt = Math.min(0.05, rawDt);
    last = t;

    // Scroll speed in px/s, smoothed, so the flight speeds up and calms down gently.
    const ds = scrollY - lastScroll;
    lastScroll = scrollY;
    velocity += (ds / dt - velocity) * Math.min(1, dt * 6);
    if (Math.abs(velocity) < 1) velocity = 0;

    mx += (tmx - mx) * 0.04;
    my += (tmy - my) * 0.04;
    stepAtmos(1 - Math.exp(-dt * 1.6));

    // The gas moves slowly: 30 fps is enough unless the page or pointer is moving.
    const busy = Math.abs(velocity) > 2 || t - lastInput < 600;
    if (gas?.ready && (busy || t - gasLast > 32)) {
      drawGas(t);
      gasLast = t;
      // Slow machine: lower the gas resolution step by step.
      if (!coarse && rawDt > 0.028) {
        slowFrames++;
        if (slowFrames > 45 && gas.scale > gas.minScale) {
          gas.scale = Math.max(gas.minScale, gas.scale * 0.8);
          gas.resize();
          slowFrames = 0;
        }
      } else slowFrames = Math.max(0, slowFrames - 1);
    }

    const c = ctx!;
    c.clearRect(0, 0, W, H);
    drawField(t, true);
    drawFlight(dt, true);
    drawMeteor(dt, t);

    if (!gas?.ready) {
      for (const el of nebulae) {
        const f = Number(el.dataset.nebula || 1);
        el.style.transform = `translate3d(${(mx * 28 * f + Math.sin(scrollY / 900) * 40 * f).toFixed(1)}px, ${(my * 22 * f - scrollY * 0.05 * f).toFixed(1)}px, 0) rotate(${(scrollY * 0.006 * f).toFixed(2)}deg)`;
      }
    }
  }

  function drawStill(): void {
    stepAtmos(1);
    drawGas(performance.now());
    ctx!.clearRect(0, 0, W, H);
    drawField(0, false);
    drawFlight(0, false);
  }

  function start(): void {
    if (running) return;
    if (isPaused()) {
      drawStill();
      return;
    }
    running = true;
    last = performance.now();
    lastScroll = scrollY;
    raf = requestAnimationFrame(frame);
  }

  function stop(): void {
    running = false;
    cancelAnimationFrame(raf);
  }

  function setAtmos(name: string): void {
    if (!name || root.dataset.atmos === name) return;
    root.dataset.atmos = name;
    target = ATMOS[name] ?? ATMOS.hero;
    if (!running) drawStill();
  }

  // Atmosphere: whichever [data-atmos] block crosses the middle of the screen.
  const zones = Array.from(document.querySelectorAll<HTMLElement>('[data-atmos]'));
  if (zones.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setAtmos((e.target as HTMLElement).dataset.atmos ?? '');
      },
      { rootMargin: '-48% 0px -48% 0px' },
    );
    zones.forEach((z) => io.observe(z));
  }

  resize(true);
  window.addEventListener('resize', () => {
    resize();
    if (!running) drawStill();
  });
  window.addEventListener(
    'scroll',
    () => {
      scrollY = window.scrollY;
      if (!running && !reduce) drawStill();
    },
    { passive: true },
  );
  if (!coarse && !reduce) {
    window.addEventListener(
      'pointermove',
      (e) => {
        tmx = (e.clientX / W - 0.5) * 2;
        tmy = (e.clientY / H - 0.5) * 2;
        lastInput = performance.now();
      },
      { passive: true },
    );
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  new MutationObserver(() => {
    if (root.classList.contains('motion-paused')) {
      stop();
      drawStill();
    } else start();
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  root.classList.add('cosmos-ok');
  start();
}
