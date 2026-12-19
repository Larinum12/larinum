/**
 * Deep-space gas drawn by the GPU: a fragment shader with domain-warped fractal noise.
 * Most of the sky stays black; a few large clouds carry filaments, hot cores and dark
 * dust lanes, and a faint band of the Milky Way crosses the sky. Colours and density
 * come from the section on screen; scrolling moves the camera through the gas.
 *
 * Cost control:
 *  - the canvas renders at a fraction of the screen resolution (the gas is soft, so it scales up cleanly);
 *  - the shader compiles in the background (KHR_parallel_shader_compile) and the page never
 *    waits for it: `ready` turns true and onReady() fires when the gas can be drawn; without
 *    the extension the compile waits for the next idle moment;
 *  - createGas() returns null when WebGL is missing or only software rendering is available:
 *    then the CSS nebulae stay as the fallback.
 */

export type RGB3 = [number, number, number];

export interface GasFrame {
  /** Seconds since start. */
  time: number;
  /** Scroll distance in screen heights. */
  travel: number;
  /** Pointer position, -1..1 on both axes. */
  mx: number;
  my: number;
  /** Section colours, 0..1. */
  a: RGB3;
  b: RGB3;
  c: RGB3;
  /** How much gas the section has, 0..1. */
  density: number;
  /** Where the section's main cloud glows: screen position (x, y in screen heights from the centre) and strength. */
  anchor: RGB3;
}

export interface Gas {
  /** False until the shader has compiled; draw() does nothing before that. */
  readonly ready: boolean;
  draw(frame: GasFrame): void;
  resize(): void;
  /** Render scale relative to CSS pixels. Lowered when frames get slow. */
  scale: number;
  readonly minScale: number;
}

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

/** octaves: detail of the main noise (5 on desktop, 4 on touch screens). Masks use 3. */
const frag = (octaves: number) => `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uTravel;
uniform vec2 uMouse;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform float uDensity;
uniform vec3 uAnchor;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < ${octaves}; i++) {
    v += a * noise(p);
    p = ROT * p;
    a *= 0.5;
  }
  return v;
}

float fbm3(vec2 p) {
  float v = 0.5 * noise(p);
  p = ROT * p;
  v += 0.25 * noise(p);
  p = ROT * p;
  return v + 0.125 * noise(p);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.032;

  // The camera leans with the pointer and travels through the gas as the page scrolls.
  // It also drifts on its own, slowly enough to feel like distance, fast enough to see within seconds.
  vec2 p = uv * 1.2 + vec2(1.9 + uMouse.x * 0.05 + uTravel * 0.07 + uTime * 0.009, -1.3 - uMouse.y * 0.04 - uTravel * 0.38 - uTime * 0.005);
  float ang = uTravel * 0.05;
  p = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p;

  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm3(p + 3.2 * q + vec2(1.7, 9.2) + 0.6 * t), fbm3(p + 3.2 * q + vec2(8.3, 2.8) - 0.5 * t));
  float f = fbm(p + 2.6 * r);

  // A few big clouds; the rest of the sky stays black. Denser sections grow bigger clouds.
  float clouds = smoothstep(0.66 - 0.26 * uDensity, 0.9, fbm3(p * 0.4 + vec2(3.1, -t * 0.4)));
  // Each section also lights its own cloud where the layout leaves room for it.
  clouds = max(clouds, uAnchor.z * smoothstep(1.0, 0.05, length((uv - uAnchor.xy) * vec2(0.85, 1.1))));
  float gas = pow(smoothstep(0.42, 0.95, f) * clouds, 1.2);
  float fil = pow(1.0 - abs(2.0 * fbm3(p * 2.3 + r * 1.6) - 1.0), 7.0) * clouds;
  float dust = smoothstep(0.48, 0.76, fbm3(p * 1.9 - r * 1.4 + 11.0));

  vec3 col = mix(uB, uA, clamp(length(q) * 0.9, 0.0, 1.0));
  col = mix(col, uC, clamp(r.y * r.y * 1.3, 0.0, 1.0));
  vec3 c = col * (gas * 0.9 + fil * 0.55);
  // Hot cores burn towards white.
  c += mix(uC, vec3(1.0), 0.3) * pow(gas, 3.0) * 0.95;
  c *= 1.0 - dust * 0.92;
  c *= 0.25 + 0.75 * uDensity;

  // The Milky Way: a faint diagonal band of unresolved stars, cut by its own dust.
  float band = exp(-pow((p.y * 0.9 - p.x * 0.5 + 0.35) * 2.2, 2.0));
  float grain = noise(p * 7.0 + 4.0) * 0.6 + noise(p * 15.0) * 0.4;
  c += vec3(0.6, 0.64, 0.86) * band * pow(grain, 3.0) * 0.3 * (1.0 - dust * 0.85);

  // Everything falls off to pure black towards the edges of the screen.
  c *= smoothstep(1.35, 0.2, length(uv * vec2(0.8, 1.0)));
  c = max(c, vec3(0.004, 0.004, 0.012));
  c += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

/** Software renderers draw this shader on the CPU: not worth it, the CSS fallback is lighter. */
function isSoftware(gl: WebGLRenderingContext): boolean {
  const masked = String(gl.getParameter(gl.RENDERER) ?? '');
  if (/swiftshader|llvmpipe|software|basic render/i.test(masked)) return true;
  if (!/webkit webgl/i.test(masked)) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const real = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '') : '';
  return /swiftshader|llvmpipe|software|basic render/i.test(real);
}

const whenIdle = (fn: () => void) => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 2500 });
  else setTimeout(fn, 600);
};

export function createGas(canvas: HTMLCanvasElement, touch: boolean, onReady: () => void): Gas | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true,
    });
  } catch {
    gl = null;
  }
  if (!gl || isSoftware(gl)) return null;
  const g = gl;

  // The context exists from here on; the program arrives later.
  let prog: WebGLProgram | null = null;
  let lost = false;
  const u: Record<string, WebGLUniformLocation | null> = {};

  const gas: Gas = {
    ready: false,
    scale: touch ? 0.3 : 0.45,
    minScale: 0.2,
    resize() {
      const w = Math.max(1, Math.round(window.innerWidth * gas.scale));
      const h = Math.max(1, Math.round(window.innerHeight * gas.scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      g.viewport(0, 0, w, h);
      if (prog) g.uniform2f(u.uRes, w, h);
    },
    draw(f) {
      if (lost || !prog) return;
      g.uniform1f(u.uTime, f.time);
      g.uniform1f(u.uTravel, f.travel);
      g.uniform2f(u.uMouse, f.mx, f.my);
      g.uniform3f(u.uA, f.a[0], f.a[1], f.a[2]);
      g.uniform3f(u.uB, f.b[0], f.b[1], f.b[2]);
      g.uniform3f(u.uC, f.c[0], f.c[1], f.c[2]);
      g.uniform1f(u.uDensity, f.density);
      g.uniform3f(u.uAnchor, f.anchor[0], f.anchor[1], f.anchor[2]);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
  };

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    document.documentElement.classList.remove('gas-ok');
  });

  const finish = (vs: WebGLShader, fs: WebGLShader, p: WebGLProgram) => {
    if (lost || !g.getProgramParameter(p, g.LINK_STATUS)) {
      g.deleteProgram(p);
      g.deleteShader(vs);
      g.deleteShader(fs);
      return;
    }
    g.useProgram(p);
    const buffer = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(p, 'p');
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    for (const name of ['uRes', 'uTime', 'uTravel', 'uMouse', 'uA', 'uB', 'uC', 'uDensity', 'uAnchor']) {
      u[name] = g.getUniformLocation(p, name);
    }
    prog = p;
    (gas as { ready: boolean }).ready = true;
    gas.resize();
    onReady();
  };

  const build = () => {
    const vs = g.createShader(g.VERTEX_SHADER);
    const fs = g.createShader(g.FRAGMENT_SHADER);
    const p = g.createProgram();
    if (!vs || !fs || !p) return;
    g.shaderSource(vs, VERT);
    g.shaderSource(fs, frag(touch ? 4 : 5));
    g.compileShader(vs);
    g.compileShader(fs);
    g.attachShader(p, vs);
    g.attachShader(p, fs);
    g.linkProgram(p);
    const parallel = g.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    if (!parallel) {
      finish(vs, fs, p);
      return;
    }
    // Ask the GPU process without blocking; check again each frame until it is done.
    const poll = () => {
      if (lost) return;
      if (g.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) finish(vs, fs, p);
      else requestAnimationFrame(poll);
    };
    poll();
  };

  gas.resize();
  if (g.getExtension('KHR_parallel_shader_compile')) requestAnimationFrame(build);
  else whenIdle(build);
  return gas;
}
