export const LOUPE_MODES = [
  'coarse dot',
  'line screen',
  'stochastic grain',
  'off-register dots',
] as const;

export interface RisoViewSpec {
  tx: number;
  ty: number;
  headPx: number;
  lensR: number;
  wander: { x0: number; x1: number; y0: number; y1: number };
}

export interface RisoStageState {
  off: { x: number; y: number };
  lens: {
    x: number;
    y: number;
    user: boolean;
    r: number;
    mode: number;
    rough: number;
  };
  params: { scroll: number };
  webgl: boolean;
  hold: (x: number | null, y?: number) => void;
  setInks: (inkA: string, inkB: string) => void;
  onFrame: (cb: (state: RisoStageState, dt: number) => void) => void;
  onPass: (cb: () => void) => void;
  destroy: () => void;
}

export interface RisoStageOptions {
  src: string;
  playbackRate?: number;
  paper: string;
  inkA: string;
  inkB: string;
  orangeFill: number;
  restOffset: [number, number];
  view: (width: number, height: number) => RisoViewSpec;
  onReady?: () => void;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VERT_SRC = `#version 300 es
in vec2 p;
out vec2 vUv;
void main() {
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/**
 * Two-ink Risograph fragment shader:
 * - Separates the hosted flower video luminance into Ink A (blue halftone) and Ink B (orange screen at offset)
 * - Multiplies both translucent soy inks onto procedural fibrous cream paper
 * - Renders an interactive magnifying loupe cycling 4 screen modes with velocity roughness
 * - Sweeps a diagonal roller pass every ~6–8s with wet ink boost and speckle burst
 */
const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;

uniform sampler2D uA, uB;
uniform vec2 uRes, uVid, uFocus, uPtr, uOff, uPassD, uPaperA, uPaperB;
uniform float uZoom, uMix, uTime, uDpr, uLensR, uLens, uOFill, uMode, uRough, uScroll, uPassX, uBurst, uSeed, uInkK;
uniform vec3 uPaper, uInkA, uInkB;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

vec3 rawSample(vec2 uv, float lod) {
  vec2 c = vec2(clamp(uv.x, 0.0, 1.0), clamp(uv.y, 0.0, 1.0));
  return mix(textureLod(uA, c, lod).rgb, textureLod(uB, c, lod).rgb, uMix);
}

float inside(vec2 uv) {
  return step(0.0, uv.x) * step(uv.x, 1.0) * step(uv.y, 1.0);
}

// Ink coverage: paper red ~0.88, solid ink red ~0.17. Below uv.y < 0 only the stem carries on.
float densL(vec2 uv, float lod) {
  float d = clamp((0.855 - rawSample(uv, lod).r) / 0.68, 0.0, 1.0) * inside(uv);
  if (uv.y < 0.0) d *= smoothstep(0.034, 0.016, abs(uv.x - 0.69));
  return d;
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float screenDot(vec2 fc, float d, float cell, float ang) {
  vec2 g = (rot(ang) * fc) / cell;
  vec2 f = fract(g) - 0.5;
  float r = sqrt(clamp(d, 0.0, 1.0)) * 0.6;
  float aa = 1.1 / cell;
  return smoothstep(r + aa, r - aa, length(f));
}

float screenLine(vec2 fc, float d, float cell, float ang) {
  vec2 g = (rot(ang) * fc) / cell;
  float f = abs(fract(g.y) - 0.5);
  float w = clamp(d, 0.0, 1.0) * 0.5;
  float aa = 1.1 / cell;
  return smoothstep(w + aa, w - aa, f);
}

vec2 loupeMode(int k, vec2 fc, vec2 uvB, vec2 uvO, float cell, float dpr) {
  float dA = densL(uvB, 2.4);
  float dO = densL(uvO, 2.4) * 0.9;
  if (k == 0) {
    return vec2(screenDot(fc, dA, cell, 0.2618), screenDot(fc, dO, cell, 1.309));
  }
  if (k == 1) {
    return vec2(screenLine(fc, dA, cell * 0.72, 0.7854), screenLine(fc, dO, cell * 0.72, -0.2618));
  }
  if (k == 2) {
    float g = (1.25 + 1.4 * uRough) * dpr;
    vec2 id = floor(fc / g);
    float nA = hash(id + uSeed);
    float nO = hash(id + 17.3 + uSeed);
    return vec2(smoothstep(nA - 0.05, nA + 0.05, pow(dA, 1.15)), smoothstep(nO - 0.05, nO + 0.05, dO * 0.85));
  }
  float big = cell * 1.85;
  float dO2 = densL(uvO + vec2(-0.011, 0.008), 2.6) * 0.9;
  return vec2(
    screenDot(fc, dA, big, 0.2618),
    screenDot(fc + vec2(big * 0.38, -big * 0.22), dO2, big, 0.2618)
  );
}

void main() {
  float ar = uRes.x / uRes.y;
  float vr = uVid.x / uVid.y;
  vec2 s = ar > vr ? vec2(1.0, vr / ar) : vec2(ar / vr, 1.0);
  vec2 uv = (vUv - 0.5) * s / uZoom + uFocus;
  vec2 fc = vUv * uRes;
  float dpr = uDpr;

  // Scroll scrubs a slight rotation, gentle zoom, and vertical plate split
  vec2 rel = (uv - uFocus) * vec2(vr, 1.0);
  rel = rot(-uScroll * 0.12) * rel / (1.0 + uScroll * 0.16);
  uv = uFocus + rel / vec2(vr, 1.0);
  vec2 sep = vec2(0.0, 0.07 * uScroll);

  // Print pass: diagonal roller sweeps left to right, re-inking behind it
  float sw = vUv.x + (vUv.y - 0.5) * 0.14;
  float swept = smoothstep(uPassX + 0.012, uPassX - 0.012, sw);
  float behind = max(0.0, uPassX - sw);
  float wet = (uPassX > -0.5 && uPassX < 1.6) ? exp(-behind * 7.0) * swept : 0.0;
  float band = (uPassX > -0.5 && uPassX < 1.6) ? exp(-pow((sw - uPassX) / 0.016, 2.0)) : 0.0;

  vec2 uvB = uv - sep;
  vec2 uvO = uv - uOff - uPassD * swept + sep;

  // Loupe circle mask
  vec2 q = (vUv - (uPtr * 0.5 + 0.5)) * uRes;
  float dd = length(q) / min(uRes.x, uRes.y);
  float L = smoothstep(uLensR, uLensR - 0.012, dd) * uLens;

  // Ink A (blue)
  float inkK = uInkK * (1.0 + 0.22 * wet);
  float dB = densL(uvB, 0.0) * inkK;
  float cA = smoothstep(0.22, 0.8, dB);

  // Ink B (orange): offset silhouette re-screened at 75 deg + fringe
  float sil = smoothstep(0.1, 0.4, densL(uvO, 3.2));
  float tone = densL(uvO, 2.0);
  float cO = screenDot(fc, uOFill * (0.4 + 0.6 * tone) * inkK, 5.5 * dpr, 1.309) * sil;
  float fringe = sil * (1.0 - smoothstep(0.08, 0.5, densL(uvB, 2.0)));
  cO = max(cO, fringe * 0.88);

  if (L > 0.001) {
    float cell = 11.0 * dpr * (1.0 + 0.85 * uRough);
    vec2 j = (vec2(vnoise(fc / (5.0 * dpr)), vnoise(fc / (5.0 * dpr) + 7.0)) - 0.5) * uRough * 0.006;
    float m = mod(uMode, 4.0);
    int k0 = int(floor(m));
    int k1 = int(mod(floor(m) + 1.0, 4.0));
    float f = fract(m);
    vec2 a0 = loupeMode(k0, fc, uvB + j, uvO - j, cell, dpr);
    vec2 lp = a0;
    if (f > 0.001) {
      vec2 a1 = loupeMode(k1, fc, uvB + j, uvO - j, cell, dpr);
      // Ragged ink dissolve between loupe screen modes
      float n = vnoise(fc / (16.0 * dpr) + uSeed);
      float wipe = smoothstep(n - 0.1, n + 0.1, f * 1.24 - 0.12);
      lp = mix(a0, a1, wipe);
    }
    lp *= inkK;
    cA = mix(cA, lp.x, L);
    cO = mix(cO, lp.y, L);
  }

  // Ink mottle + tiny paper-white pinholes
  float mott = 0.86 + 0.14 * vnoise(fc / (2.2 * dpr));
  float speck = 1.0 - 0.55 * smoothstep(0.93, 0.99, hash(floor(fc / (1.2 * dpr))));
  cA *= mott * speck;
  cO *= (0.9 + 0.1 * vnoise(fc / (2.8 * dpr) + 9.0)) * speck;

  // Cream paper stock with subtle mottle and organic fibres
  vec2 pf = fc - mix(uPaperA, uPaperB, swept) * dpr;
  vec3 col = uPaper * (1.0 - 0.05 * vnoise(pf / (46.0 * dpr)) - 0.03 * vnoise(pf / (7.0 * dpr)));
  vec2 pc = pf / (34.0 * dpr);
  vec2 id = floor(pc);
  float hh = hash(id);
  if (hh > 0.78) {
    vec2 ctr = vec2(0.2 + 0.6 * hash(id + 7.0), 0.2 + 0.6 * hash(id + 13.0));
    float a = hash(id + 3.0) * 6.2832;
    vec2 d = fract(pc) - ctr;
    vec2 dir = vec2(cos(a), sin(a));
    float t = clamp(dot(d, dir), -0.14, 0.14);
    float dist = length(d - dir * t);
    col *= 1.0 - 0.22 * smoothstep(0.012, 0.0, dist) * (0.5 + 0.5 * hash(id + 21.0));
  }

  // Translucent soy-ink overprint (multiply)
  col *= mix(vec3(1.0), uInkA, clamp(cA, 0.0, 1.0));
  col *= mix(vec3(1.0), uInkB, clamp(cO, 0.0, 1.0));

  // Ink speckle burst trailing the roller
  if (uBurst > 0.01) {
    vec2 sc = fc / (3.0 * dpr);
    vec2 sid = floor(sc);
    float h1 = hash(sid + uSeed * 3.1);
    float near = exp(-abs(sw - uPassX) * 5.0) * step(sw, uPassX + 0.02);
    float th = 1.0 - 0.012 * uBurst * near;
    if (h1 > th) {
      float rr = 0.18 + 0.3 * hash(sid + 5.0);
      float dot1 = smoothstep(rr, rr - 0.08, length(fract(sc) - 0.5));
      vec3 ink = hash(sid + 9.0) > 0.55 ? uInkB : uInkA;
      col *= mix(vec3(1.0), ink, dot1 * 0.9);
    }
  }

  // Roller shadow band + subtle highlight edge
  col *= 1.0 - 0.085 * band;
  col += 0.035 * exp(-pow((sw - uPassX - 0.02) / 0.006, 2.0)) * step(-0.5, uPassX);

  // Loupe rim ring
  float ring = smoothstep(uLensR + 0.003, uLensR, dd) - smoothstep(uLensR, uLensR - 0.003, dd);
  col = mix(col, uInkB * 0.9, clamp(ring * uLens * 1.6, 0.0, 1.0));

  // Soft edge darkening + light static paper grain
  vec2 dv = vUv - 0.5;
  col *= 1.0 - 0.07 * smoothstep(0.35, 0.95, length(dv * vec2(1.0, 1.2)));
  col += (hash(fc / (dpr * 0.9) + floor(uTime * 8.0) * 3.1) - 0.5) * 0.028;

  o = vec4(col, 1.0);
}`;

export function createRisoStage(
  canvas: HTMLCanvasElement,
  options: RisoStageOptions
): RisoStageState {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frameListeners: Array<(s: RisoStageState, dt: number) => void> = [];
  const passListeners: Array<() => void> = [];

  const rest = { x: options.restOffset[0], y: options.restOffset[1] };
  const off = { x: rest.x, y: rest.y };
  const lens = { x: 0, y: 0, user: false, r: 120, mode: 0, rough: 0 };
  const params = { scroll: 0 };

  let inkA = hexToRgb01(options.inkA);
  let inkB = hexToRgb01(options.inkB);
  const paperCol = hexToRgb01(options.paper);

  let holdTarget: { x: number; y: number } | null = null;
  let holdStart = 0;

  const state: RisoStageState = {
    webgl: false,
    off,
    lens,
    params,
    hold(x, y = 0) {
      holdTarget = x === null ? null : { x, y };
      holdStart = performance.now();
    },
    setInks(a, b) {
      inkA = hexToRgb01(a);
      inkB = hexToRgb01(b);
    },
    onFrame(cb) {
      frameListeners.push(cb);
    },
    onPass(cb) {
      passListeners.push(cb);
    },
    destroy() {},
  };

  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!gl) {
    canvas.style.display = 'none';
    return state;
  }
  state.webgl = true;

  // Dual synchronized video elements offset by half duration for seamless crossfade looping
  const makeVideo = () => {
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'metadata';
    v.crossOrigin = 'anonymous';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.src = options.src;
    return v;
  };
  const vidA = makeVideo();
  const vidB = makeVideo();

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || 'WebGL2 shader compile failed');
    }
    return shader;
  };

  const prog = gl.createProgram()!;
  const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // Fullscreen triangle covering clip space
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const posLoc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const locCache: Record<string, WebGLUniformLocation | null> = {};
  const uLoc = (name: string) =>
    locCache[name] !== undefined
      ? locCache[name]
      : (locCache[name] = gl.getUniformLocation(prog, name));

  const createTex = (unit: number) => {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([239, 230, 214, 255])
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };
  const texA = createTex(0);
  const texB = createTex(1);
  gl.uniform1i(uLoc('uA'), 0);
  gl.uniform1i(uLoc('uB'), 1);

  const uploadVideo = (tex: WebGLTexture, unit: number, video: HTMLVideoElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  let videoStarted = false;
  const startVideos = () => {
    if (videoStarted) return;
    videoStarted = true;
    const rate = options.playbackRate ?? 0.85;
    vidA.playbackRate = rate;
    vidB.playbackRate = rate;
    if (Number.isFinite(vidA.duration) && vidA.duration > 0) {
      vidB.currentTime = vidA.duration / 2;
    }
    if (reduced) {
      vidA.currentTime = Math.min(5, (vidA.duration || 8) * 0.6);
    } else {
      vidA.play().catch(() => {});
      vidB.play().catch(() => {});
    }
  };

  vidA.addEventListener('loadedmetadata', startVideos);
  vidA.load();
  vidB.load();
  if (vidA.readyState >= 1) startVideos();

  // Geometry & DPR management (capped at 2x, adapts down on slow frames)
  let dpr = 1;
  let maxDpr = Math.min(window.devicePixelRatio || 1, 2);
  let wander = { x0: 0, x1: 1, y0: 0, y1: 1 };
  let zoom = 1;
  let focus: [number, number] = [0.5, 0.5];
  let lensR = 0.17;
  let flowerGeo: { x: number; y: number; r: number } | null = null;
  const flowerCenter = { cx: 0.665, cyUp: 0.52, headH: 0.96 };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(2, Math.round(rect.width * dpr));
    const ch = Math.max(2, Math.round(rect.height * dpr));
    canvas.width = cw;
    canvas.height = ch;
    gl.viewport(0, 0, cw, ch);

    const w = rect.width || 1;
    const h = rect.height || 1;
    const spec = options.view(w, h);
    lensR = spec.lensR;

    const vw = vidA.videoWidth || 1920;
    const vh = vidA.videoHeight || 1080;
    const vr = vw / vh;
    const ar = w / h;
    const scale = ar > vr ? [1, vr / ar] : [ar / vr, 1];
    zoom = ((spec.headPx / flowerCenter.headH) * scale[1]) / h;
    focus = [
      flowerCenter.cx - ((spec.tx - 0.5) * scale[0]) / zoom,
      flowerCenter.cyUp - ((1 - spec.ty - 0.5) * scale[1]) / zoom,
    ];
    flowerGeo = { x: spec.tx * w, y: spec.ty * h, r: spec.headPx / 2 };
    lens.r = lensR * Math.min(w, h);
    wander = spec.wander;
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  vidA.addEventListener('loadedmetadata', resize);

  // Pointer tracking for interactive loupe
  const host = canvas.parentElement || canvas;
  let lastPtrTime = -1e9;
  let lx = 0;
  let ly = 0;
  let px = 0;
  let py = 0;
  let lensInited = false;

  const onPointerMove = (ev: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    px = ev.clientX - rect.left;
    py = ev.clientY - rect.top;
    if (ev.pointerType === 'mouse' || ev.pointerType === 'pen') {
      lastPtrTime = performance.now();
    }
  };
  host.addEventListener('pointermove', onPointerMove, { passive: true });

  // Pause rendering + video decoding when hero is scrolled out of view or tab is hidden
  let visible = true;
  let tabHidden = document.hidden;
  const syncPlayback = () => {
    if (reduced) return;
    if (visible && !tabHidden) {
      vidA.play().catch(() => {});
      vidB.play().catch(() => {});
    } else {
      vidA.pause();
      vidB.pause();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      syncPlayback();
    },
    { threshold: 0 }
  );
  io.observe(host);

  const onVis = () => {
    tabHidden = document.hidden;
    syncPlayback();
  };
  document.addEventListener('visibilitychange', onVis);

  // Physics & animation state
  let rafId = 0;
  let destroyed = false;
  let readyFired = false;
  let lastTime = performance.now();
  let elapsed = 0;
  let vx = 0;
  let vy = 0;
  let rough = 0;
  let modeAccum = 0;
  let idleBlend = 1;
  let slowFrames = 0;

  // Print pass state
  let nextPassAt = reduced ? 1e9 : 6.5;
  let passElapsed = -1;
  const passDuration = 1.45;
  const passDelta = { x: 0, y: 0 };
  const paperA = { x: 0, y: 0 };
  const paperB = { x: 0, y: 0 };
  let burst = 0;
  let seed = 1;

  const tick = (now: number) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!visible || tabHidden) return;
    elapsed += dt;

    // Loupe position: follow mouse/pen when active, otherwise smoothly wander over flower
    const userActive = now - lastPtrTime < 2800;
    lens.user = userActive;
    const idleTarget = userActive ? 0 : 1;
    idleBlend += (idleTarget - idleBlend) * (1 - Math.exp(-dt * 2.2));

    let tx = 0;
    let ty = 0;
    if (userActive) {
      tx = px;
      ty = py;
    } else if (flowerGeo) {
      const a = reduced ? 0.6 : elapsed * 0.42;
      tx = flowerGeo.x + Math.cos(a) * flowerGeo.r * 0.34;
      ty = flowerGeo.y + Math.sin(a * 1.35) * flowerGeo.r * 0.28;
      tx = Math.max(wander.x0, Math.min(wander.x1, tx));
      ty = Math.max(wander.y0, Math.min(wander.y1, ty));
    }

    if (!lensInited && flowerGeo) {
      lx = tx;
      ly = ty;
      lensInited = true;
    }

    const follow = 1 - Math.exp(-(userActive ? 14 : 2.4) * dt);
    const prevX = lx;
    const prevY = ly;
    lx += (tx - lx) * follow;
    ly += (ty - ly) * follow;
    lens.x = lx;
    lens.y = ly;

    // Loupe velocity drives screen coarseness / roughness
    const distMoved = Math.hypot(lx - prevX, ly - prevY);
    const speed = dt > 0 ? distMoved / dt : 0;
    const roughTarget = Math.min(1, Math.max(0, (speed - 350) / 1900));
    rough += (roughTarget - rough) * (1 - Math.exp(-dt * (roughTarget > rough ? 10 : 1.6)));

    if (!reduced || userActive) {
      modeAccum += distMoved / 600 + (reduced ? 0 : dt * 0.045);
    }
    const modeFloor = Math.floor(modeAccum);
    const modeFrac = modeAccum - modeFloor;
    const smoothStep = (t: number) => t * t * (3 - 2 * t);
    const modeVal = modeFloor + smoothStep(Math.max(0, (modeFrac - 0.72) / 0.28));
    lens.mode = modeVal;
    lens.rough = rough;

    // Periodic print-pass roller sweep
    if (!reduced && elapsed > nextPassAt && passElapsed < 0) {
      passElapsed = 0;
      seed = 1 + Math.random() * 40;
      const nx = options.restOffset[0] + (Math.random() - 0.5) * 0.006;
      const ny = options.restOffset[1] + (Math.random() - 0.5) * 0.004;
      passDelta.x = nx - rest.x;
      passDelta.y = ny - rest.y;
      paperB.x = paperA.x + (Math.random() - 0.5) * 3;
      paperB.y = paperA.y + (Math.random() - 0.5) * 2;
      burst = 1;
      passListeners.forEach((cb) => cb());
    }

    let passX = -1;
    if (passElapsed >= 0) {
      passElapsed += dt;
      const p = Math.min(1, passElapsed / passDuration);
      const easeInOut = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      passX = -0.12 + easeInOut * 1.52;
      if (p >= 1) {
        rest.x += passDelta.x;
        rest.y += passDelta.y;
        off.x += passDelta.x;
        off.y += passDelta.y;
        passDelta.x = 0;
        passDelta.y = 0;
        paperA.x = paperB.x;
        paperA.y = paperB.y;
        passElapsed = -1;
        passX = -1;
        nextPassAt = elapsed + 6 + Math.random() * 2;
      }
    } else {
      burst = Math.max(0, burst - dt * 1.4);
    }

    // Spring-damper misregistration physics
    let targetX = rest.x;
    let targetY = rest.y;
    if (!reduced) {
      const amp = 1 + idleBlend * 1.8;
      targetX +=
        (Math.sin(elapsed * 0.9) * 0.0016 +
          Math.sin(elapsed * 0.23 + 0.5) * 0.0012 * idleBlend) *
        amp;
      targetY +=
        (Math.sin(elapsed * 0.7 + 1.1) * 0.0011 +
          Math.sin(elapsed * 0.19) * 0.0009 * idleBlend) *
        amp;
    }
    if (holdTarget && now - holdStart >= 0) {
      targetX = holdTarget.x;
      targetY = holdTarget.y;
    }

    const stiffness = 90;
    const damping = holdTarget ? 16 : 7.5;
    const subSteps = 4;
    const hdt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      vx += ((targetX - off.x) * stiffness - vx * damping) * hdt;
      vy += ((targetY - off.y) * stiffness - vy * damping) * hdt;
      off.x += vx * hdt;
      off.y += vy * hdt;
    }
    if (!Number.isFinite(off.x) || !Number.isFinite(off.y)) {
      off.x = targetX;
      off.y = targetY;
      vx = 0;
      vy = 0;
    }

    const inkK = reduced ? 1 : 1 + (0.07 * Math.sin(elapsed * 1.15) - 0.02) * idleBlend;

    if (vidA.readyState >= 2) {
      uploadVideo(texA, 0, vidA);
      const bReady = vidB.readyState >= 2;
      if (bReady) uploadVideo(texB, 1, vidB);

      let mixVal = 0;
      const dur = vidA.duration;
      if (bReady && Number.isFinite(dur) && dur > 0) {
        const wA = Math.pow(Math.sin(Math.PI * ((vidA.currentTime % dur) / dur)), 2);
        const wB = Math.pow(Math.sin(Math.PI * ((vidB.currentTime % dur) / dur)), 2);
        mixVal = wB / Math.max(1e-4, wA + wB);
      }

      const rect = canvas.getBoundingClientRect();
      gl.uniform2f(uLoc('uRes'), canvas.width, canvas.height);
      gl.uniform2f(uLoc('uVid'), vidA.videoWidth || 1920, vidA.videoHeight || 1080);
      gl.uniform2f(uLoc('uFocus'), focus[0], focus[1]);
      gl.uniform2f(
        uLoc('uPtr'),
        (lx / Math.max(1, rect.width)) * 2 - 1,
        -((ly / Math.max(1, rect.height)) * 2 - 1)
      );
      gl.uniform2f(uLoc('uOff'), off.x, off.y);
      gl.uniform2f(uLoc('uPassD'), passDelta.x, passDelta.y);
      gl.uniform2f(uLoc('uPaperA'), paperA.x, -paperA.y);
      gl.uniform2f(uLoc('uPaperB'), paperB.x, -paperB.y);
      gl.uniform1f(uLoc('uZoom'), zoom);
      gl.uniform1f(uLoc('uMix'), mixVal);
      gl.uniform1f(uLoc('uTime'), reduced ? 0 : elapsed);
      gl.uniform1f(uLoc('uDpr'), dpr);
      gl.uniform1f(uLoc('uLensR'), lensR);
      gl.uniform1f(uLoc('uLens'), 1);
      gl.uniform1f(uLoc('uOFill'), options.orangeFill);
      gl.uniform1f(uLoc('uMode'), modeVal);
      gl.uniform1f(uLoc('uRough'), rough);
      gl.uniform1f(uLoc('uScroll'), reduced ? params.scroll * 0.4 : params.scroll);
      gl.uniform1f(uLoc('uPassX'), passX);
      gl.uniform1f(uLoc('uBurst'), burst);
      gl.uniform1f(uLoc('uSeed'), seed);
      gl.uniform1f(uLoc('uInkK'), inkK);
      gl.uniform3f(uLoc('uPaper'), paperCol[0], paperCol[1], paperCol[2]);
      gl.uniform3f(uLoc('uInkA'), inkA[0], inkA[1], inkA[2]);
      gl.uniform3f(uLoc('uInkB'), inkB[0], inkB[1], inkB[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!readyFired) {
        readyFired = true;
        canvas.dataset.ready = '1';
        options.onReady?.();
      }
    }

    frameListeners.forEach((cb) => cb(state, dt));

    // Step down DPR if frame times consistently exceed 34ms (~30fps)
    if (dt > 0.034) {
      slowFrames++;
    } else {
      slowFrames = Math.max(0, slowFrames - 2);
    }
    if (slowFrames > 50 && maxDpr > 1) {
      maxDpr = Math.max(1, maxDpr - 0.5);
      slowFrames = 0;
      resize();
    }
  };

  rafId = requestAnimationFrame(tick);

  state.destroy = () => {
    destroyed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    host.removeEventListener('pointermove', onPointerMove);
    vidA.removeEventListener('loadedmetadata', startVideos);
    vidA.removeEventListener('loadedmetadata', resize);
    vidA.pause();
    vidB.pause();
    vidA.removeAttribute('src');
    vidB.removeAttribute('src');
    vidA.load();
    vidB.load();
    gl.deleteTexture(texA);
    gl.deleteTexture(texB);
    gl.deleteBuffer(buf);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(prog);
  };

  return state;
}
