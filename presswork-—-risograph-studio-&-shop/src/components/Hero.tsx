import React, { useEffect, useRef, useState } from 'react';
import { COPY, LINKS, MEDIA } from '../data/content';
import { ProductArtwork } from '../lib/risoArt';
import {
  createRisoStage,
  LOUPE_MODES,
  type RisoStageState,
  type RisoViewSpec,
} from '../lib/risoShader';

const MAX_DRAG_X = 0.035;
const MAX_DRAG_Y = 0.012;

function getInitialSheets(): number {
  const now = new Date();
  const secondsToday =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  return 380 + Math.floor(secondsToday * 0.052);
}

function formatMm(val: number): string {
  const sign = val >= 0 ? '+' : '−';
  return `${sign}${Math.abs(val * 120).toFixed(1)}`;
}

export function Hero() {
  const heroRef = useRef<HTMLElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lensTagRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<RisoStageState | null>(null);
  const sliderRef = useRef<HTMLInputElement | null>(null);

  const [stageReady, setStageReady] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hintDone, setHintDone] = useState(false);
  const [sheets, setSheets] = useState<number>(() => getInitialSheets());
  const [regReadout, setRegReadout] = useState('x +0.5 mm · y −0.3 mm');
  const [sliderVal, setSliderVal] = useState(0);
  const [lensModeLabel, setLensModeLabel] = useState<string>(LOUPE_MODES[0]);
  const [passCount, setPassCount] = useState(1);
  const [passVisible, setPassVisible] = useState(false);

  const dragOriginRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const sliderLockUntilRef = useRef(0);
  const sliderReleaseTimerRef = useRef<number | undefined>(undefined);
  const passHideTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const heroEl = heroRef.current;
    const canvasEl = canvasRef.current;
    if (!heroEl || !canvasEl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const computeView = (w: number, h: number): RisoViewSpec => {
      const copyRect = copyRef.current?.getBoundingClientRect();
      const heroRect = heroEl.getBoundingClientRect();
      const copyRight = copyRect ? copyRect.right - heroRect.left : w * 0.45;

      if (w < 700) {
        const rad = 0.2 * Math.min(w, h);
        const copyBottom = copyRect ? copyRect.bottom - heroRect.top : h * 0.7;
        const y0 = Math.min(h - rad * 0.7, copyBottom + rad * 0.35);
        return {
          tx: 0.64,
          ty: 0.7,
          headPx: w * 1.45,
          lensR: 0.2,
          wander: {
            x0: rad * 0.7,
            x1: w - rad * 0.4,
            y0,
            y1: Math.max(y0, h - rad * 0.6),
          },
        };
      }
      if (w / h < 1.15) {
        const rad = 0.17 * Math.min(w, h);
        return {
          tx: 0.64,
          ty: 0.62,
          headPx: w * 1.1,
          lensR: 0.17,
          wander: {
            x0: w * 0.35,
            x1: w - rad * 0.5,
            y0: h * 0.3,
            y1: h - rad * 0.6,
          },
        };
      }
      const headPx = Math.min(w * 0.7, h * 1.14);
      const lensR = 0.16;
      const rad = lensR * Math.min(w, h);
      return {
        tx: 0.71,
        ty: 0.57,
        headPx,
        lensR,
        wander: {
          x0: Math.min(w * 0.58, copyRight + rad * 0.55),
          x1: w - rad * 0.45,
          y0: rad + 70,
          y1: h - rad * 0.5,
        },
      };
    };

    const stage = createRisoStage(canvasEl, {
      src: MEDIA.risoFlowerVideo,
      playbackRate: MEDIA.playbackRate,
      paper: MEDIA.paper,
      inkA: MEDIA.inkA,
      inkB: MEDIA.inkB,
      orangeFill: MEDIA.orangeFill,
      restOffset: MEDIA.restOffset,
      view: computeView,
      onReady: () => setStageReady(true),
    });

    stageRef.current = stage;
    if (!stage.webgl) {
      setWebglFallback(true);
    }

    // Organic sheet counter increment when motion is allowed
    let sheetTimer: number | undefined;
    if (!reduced) {
      const bumpSheet = () => {
        setSheets((prev) => prev + (Math.random() < 0.2 ? 2 : 1));
        sheetTimer = window.setTimeout(bumpSheet, 650 + Math.random() * 1500);
      };
      sheetTimer = window.setTimeout(bumpSheet, 1200);
    }

    // Scroll scrubbing linked to hero scroll ratio
    const onScroll = () => {
      stage.params.scroll = Math.max(
        0,
        Math.min(1, window.scrollY / Math.max(1, heroEl.offsetHeight))
      );
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Print pass callback
    stage.onPass(() => {
      setPassCount((c) => c + 1);
      setSheets((s) => s + 1);
      setPassVisible(true);
      window.clearTimeout(passHideTimerRef.current);
      passHideTimerRef.current = window.setTimeout(() => {
        setPassVisible(false);
      }, 1700);
    });

    // Per-frame UI sync (throttled to actual string/pixel diffs to avoid React re-render churn)
    let lastMx = NaN;
    let lastReadout = '';
    let lastMode = '';
    let lastTagX = -1;
    let lastTagY = -1;
    let cachedTagW = 0;

    stage.onFrame((st) => {
      const mx = Math.round(st.off.x * 330 * 10) / 10;
      const my = Math.round(-st.off.y * 330 * 10) / 10;
      if (mx !== lastMx) {
        lastMx = mx;
        heroEl.style.setProperty('--mx', String(mx));
        heroEl.style.setProperty('--my', String(my));
      }

      const nextReadout = `x ${formatMm(st.off.x)} mm · y ${formatMm(st.off.y)} mm`;
      if (nextReadout !== lastReadout) {
        lastReadout = nextReadout;
        setRegReadout(nextReadout);
      }

      if (
        !dragOriginRef.current.active &&
        performance.now() > sliderLockUntilRef.current &&
        document.activeElement !== sliderRef.current
      ) {
        const mapped = Math.round(
          ((st.off.x - MEDIA.restOffset[0]) / MAX_DRAG_X) * 100
        );
        const clamped = Math.max(-100, Math.min(100, mapped));
        setSliderVal((prev) => (prev === clamped ? prev : clamped));
      }

      const modeIdx = ((Math.round(st.lens.mode) % 4) + 4) % 4;
      const modeText =
        LOUPE_MODES[modeIdx] + (st.lens.rough > 0.35 ? ', rough' : '');
      if (modeText !== lastMode) {
        lastMode = modeText;
        setLensModeLabel(modeText);
        cachedTagW = 0;
      }

      const tagEl = lensTagRef.current;
      if (tagEl) {
        if (!cachedTagW) cachedTagW = tagEl.offsetWidth || 150;
        const heroW = heroEl.clientWidth;
        let tx = Math.round(st.lens.x + st.lens.r * 0.7);
        const ty = Math.round(st.lens.y + st.lens.r * 0.74);
        if (tx + cachedTagW > heroW - 6) {
          tx = Math.round(st.lens.x - st.lens.r * 0.7 - cachedTagW);
        }
        if (tx < 6) tx = 6;
        if (tx !== lastTagX || ty !== lastTagY) {
          lastTagX = tx;
          lastTagY = ty;
          tagEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        }
      }
    });

    return () => {
      window.clearTimeout(sheetTimer);
      window.clearTimeout(sliderReleaseTimerRef.current);
      window.clearTimeout(passHideTimerRef.current);
      window.removeEventListener('scroll', onScroll);
      stage.destroy();
      stageRef.current = null;
    };
  }, []);

  const isInteractiveTarget = (target: EventTarget | null) => {
    const el = target as HTMLElement | null;
    return !!el?.closest?.('a, button, input, select, textarea, label, .hero-bar');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button > 0 || isInteractiveTarget(e.target)) return;
    dragOriginRef.current = { active: true, x: e.clientX, y: e.clientY };
    setDragging(true);
    window.clearTimeout(sliderReleaseTimerRef.current);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is not available
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragOriginRef.current.active || !heroRef.current || !stageRef.current) {
      return;
    }
    const rect = heroRef.current.getBoundingClientRect();
    const ox = Math.max(
      -MAX_DRAG_X,
      Math.min(
        MAX_DRAG_X,
        MEDIA.restOffset[0] + ((e.clientX - dragOriginRef.current.x) / rect.width) * 0.11
      )
    );
    const oy = Math.max(
      -MAX_DRAG_Y,
      Math.min(
        MAX_DRAG_Y,
        MEDIA.restOffset[1] - ((e.clientY - dragOriginRef.current.y) / rect.height) * 0.05
      )
    );
    stageRef.current.hold(ox, oy);
  };

  const handlePointerUp = () => {
    if (!dragOriginRef.current.active) return;
    dragOriginRef.current.active = false;
    setDragging(false);
    setHintDone(true);
    stageRef.current?.hold(null);
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Number(e.target.value);
    setSliderVal(raw);
    setHintDone(true);
    const frac = raw / 100;
    stageRef.current?.hold(
      MEDIA.restOffset[0] + frac * MAX_DRAG_X,
      MEDIA.restOffset[1] - frac * MAX_DRAG_Y
    );
    sliderLockUntilRef.current = performance.now() + 1800;
    window.clearTimeout(sliderReleaseTimerRef.current);
    sliderReleaseTimerRef.current = window.setTimeout(() => {
      stageRef.current?.hold(null);
    }, 1800);
  };

  const leadWords = COPY.hero.headlineLead.split(' ');
  const accentWords = COPY.hero.headlineAccent.split(' ');

  return (
    <section
      ref={heroRef}
      className={`hero${dragging ? ' dragging' : ''}`}
      id="top"
      aria-label="Intro"
      data-stage-ready={stageReady ? '1' : '0'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <canvas ref={canvasRef} className="stage" aria-hidden="true" />

      {webglFallback && (
        <div className="hero-fallback" aria-hidden="true">
          <ProductArtwork art="poster" prefix="heroFallback" />
        </div>
      )}

      {/* Printer crop marks, dual-ink registration marks, and colour slug */}
      <div className="marks" aria-hidden="true">
        <svg className="crop tl" viewBox="0 0 40 40">
          <path d="M2 24H16M24 2V16" />
        </svg>
        <svg className="crop tr" viewBox="0 0 40 40">
          <path d="M2 24H16M24 2V16" />
        </svg>
        <svg className="crop bl" viewBox="0 0 40 40">
          <path d="M2 24H16M24 2V16" />
        </svg>
        <svg className="crop br" viewBox="0 0 40 40">
          <path d="M2 24H16M24 2V16" />
        </svg>
        <svg className="regmark r1" viewBox="-16 -16 32 32">
          <circle className="o" cx="1.5" cy="1" r="7" />
          <path className="o" d="M-13 1H15M1.5 -12V14" />
          <circle cx="0" cy="0" r="7" />
          <path d="M-14 0H14M0 -13V13" />
        </svg>
        <svg className="regmark r2" viewBox="-16 -16 32 32">
          <circle className="o" cx="1.5" cy="1" r="7" />
          <path className="o" d="M-13 1H15M1.5 -12V14" />
          <circle cx="0" cy="0" r="7" />
          <path d="M-14 0H14M0 -13V13" />
        </svg>
        <div className="slug">
          <span className="sw s1" />
          <span className="sw s2" />
          <span className="sw s3" />
          <span className="sw s4" />
          <span className="ramp" />
          <span className="slug-t">{COPY.hero.slug}</span>
        </div>
      </div>

      <div className="hero-inner">
        <div className="hero-copy" ref={copyRef}>
          <span className="chip">
            <i className="dot" aria-hidden="true" />
            <span>{COPY.hero.eyebrow}</span>
          </span>

          <h1>
            {leadWords.map((word, idx) => (
              <React.Fragment key={`lead-${idx}`}>
                <span className="w-mask">
                  <span className="w">{word}</span>
                </span>{' '}
              </React.Fragment>
            ))}
            <em>
              {accentWords.map((word, idx) => (
                <React.Fragment key={`acc-${idx}`}>
                  <span className="w-mask">
                    <span className="w">{word}</span>
                  </span>
                  {idx < accentWords.length - 1 ? ' ' : ''}
                </React.Fragment>
              ))}
            </em>
          </h1>

          <p className="hero-sub">{COPY.hero.sub}</p>

          <div className="hero-cta">
            <a className="btn solid" href={LINKS.primary}>
              <span>{COPY.hero.cta1}</span>
              <span className="arr" aria-hidden="true">
                →
              </span>
            </a>
            <a className="btn ghost" href={LINKS.secondary}>
              <span>{COPY.hero.cta2}</span>
            </a>
          </div>

          <div className="hero-bar">
            <div className="cell sheets">
              <span className="lbl">{COPY.hero.sheetsLabel}</span>
              <output className="mono-big" id="sheets">
                {sheets.toLocaleString('en-GB')}
              </output>
            </div>
            <div className="cell reg">
              <label className="lbl" htmlFor="regRange">
                {COPY.hero.regLabel}
              </label>
              <input
                ref={sliderRef}
                id="regRange"
                type="range"
                min={-100}
                max={100}
                step={1}
                value={sliderVal}
                onChange={handleSliderChange}
                aria-describedby="regOut"
              />
              <output className="reg-out" id="regOut" aria-live="off">
                {regReadout}
              </output>
            </div>
            <p className="cell hint" data-done={hintDone ? '1' : '0'}>
              {COPY.hero.hint}
            </p>
          </div>

          <div className="sticker" aria-hidden="true">
            <span>
              {COPY.hero.stickerLine1}
              <br />
              {COPY.hero.stickerLine2}
            </span>
          </div>
        </div>
      </div>

      <p className="fig-caption">{COPY.hero.fig}</p>

      <div className="lens-tag" ref={lensTagRef} aria-hidden="true">
        <i />
        <span>{COPY.hero.loupe}</span>
        <b>{lensModeLabel}</b>
      </div>

      <div
        className={`pass-tag${passVisible ? ' on' : ''}`}
        aria-hidden="true"
      >
        <i />
        <span>
          Pass <b>{passCount}</b> · re-inked
        </span>
      </div>
    </section>
  );
}
