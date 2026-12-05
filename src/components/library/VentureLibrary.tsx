import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen, Lock } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { MODULE_GROUPS, type ModuleStage } from '../../data/ventureModules';
import { MODULE_SUMMARIES } from '../opening/landingContent';
import { ICONS, SaveStatusBadge, VentureSwitcher } from '../common/VentureModuleNav';
import { GenesisLogo, GenesisMark } from '../common/GenesisMark';
import { HeaderActions } from '../common/HeaderActions';
import { ventureDisplayName } from '../../services/ventureName';
import { leadingAmount } from '../../services/amount';
import { palette, motion as motionTokens } from '../../design-system/tokens';
import type { VentureState } from '../../types/venture';

/*
 * The workspace library: every page of the venture is a book on a 3D shelf. Books stand spine out;
 * the one in front turns to show its cover, and opening it unfolds the cover into the page.
 * The shelf moves in one requestAnimationFrame loop that writes transforms straight to the DOM.
 */

type Tone = { paper: string; ink: string; accent: string };

// Each shelf is bound in its own cloth, from the brand palette (theme-independent, like the landing's 3D stage).
const TONES: Record<string, Tone> = {
  front: { paper: palette.paper, ink: palette.blue, accent: palette.orange },
  Understand: { paper: palette.blue, ink: palette.paper, accent: palette.orange },
  Plan: { paper: palette.orange, ink: palette.coal, accent: palette.blue },
  Launch: { paper: palette.lime, ink: palette.coal, accent: palette.blue },
  Run: { paper: palette.coal, ink: palette.paper, accent: palette.lime }
};

const BOOKS = MODULE_GROUPS.flatMap(group =>
  group.items.map(item => ({ ...item, group: group.title, tone: TONES[group.title ?? 'front'] }))
).map((book, i) => ({ ...book, no: i + 1 }));
type Book = (typeof BOOKS)[number];

const N = BOOKS.length;
const COPIES = 3; // the shelf loops: three copies, so there are always books to either side
const TOTAL = N * COPIES;

const SHELVES = [
  { label: 'All', group: null as string | null },
  ...MODULE_GROUPS.filter(g => g.title).map(g => ({ label: g.title as string, group: g.title }))
];

// Pages that keep their data on the account: signed-out readers are asked to sign in inside.
const ACCOUNT_ONLY = new Set<ModuleStage>(['documents', 'activity']);

/** One line from this founder's own venture for a book's cover, or '' when the page has nothing to show yet. */
export function bookFact(stage: ModuleStage, v: VentureState, unreadAlerts: number): string {
  const count = (n: number | undefined, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : '');
  switch (stage) {
    case 'overview': {
      const verdict = v.derivedInsights?.verdict;
      return verdict ? `Verdict: ${verdict.charAt(0)}${verdict.slice(1).toLowerCase()}` : '';
    }
    case 'dna':
      return v.startupDetails?.industry || v.businessDNA?.coreAttributes?.industrySector || '';
    case 'market':
      return v.marketAnalysis?.tam ? `Market size ${v.marketAnalysis.tam}` : '';
    case 'competitor':
      return count(
        v.competitorAnalysis?.peerNetwork?.length || v.competitorAnalysis?.competitorNodes?.length,
        'peer mapped',
        'peers mapped'
      );
    case 'business':
      return count(v.businessModel?.revenueStreams?.length, 'revenue stream', 'revenue streams');
    case 'financial':
      return v.financialProfile?.capitalRequired ? `${leadingAmount(v.financialProfile.capitalRequired)} to start` : '';
    case 'decisions':
      return count(v.riskOpportunity?.fullRiskMatrix?.length, 'risk area scored', 'risk areas scored');
    case 'strategy':
      return count(unreadAlerts, 'unread alert', 'unread alerts');
    default:
      return '';
  }
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const smoothstep = (x: number) => x * x * (3 - 2 * x);
/** Distance from the shelf's centre in books, the short way round the loop. */
const wrapRel = (diff: number) => mod(diff + TOTAL / 2, TOTAL) - TOTAL / 2;
/** Pushes neighbours aside so the book in front has room to turn its cover. */
const spread = (r: number) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : r > 0 ? 0.5 : -0.5);
const pad = (n: number) => String(n).padStart(2, '0');
const sizeH = (k: number) => `calc(var(--H) * ${k})`;

// The book last opened, so the shelf comes back where the reader left it.
let resumeAt = 0;

/** A line drawing on each cover, so books of one shelf still look different. */
const Motif: React.FC<{ variant: number; color: string }> = ({ variant, color }) => (
  <svg viewBox="0 0 100 178" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
    <g stroke={color} fill="none" strokeWidth="0.7" opacity="0.55">
      {variant === 0 && [10, 19, 28, 37, 46].map(r => <circle key={r} cx="74" cy="104" r={r} />)}
      {variant === 1 && Array.from({ length: 9 }, (_, i) => <line key={i} x1="34" x2="100" y1={82 + i * 6} y2={82 + i * 6} />)}
      {variant === 2 &&
        Array.from({ length: 36 }, (_, i) => (
          <circle key={i} cx={48 + (i % 6) * 9} cy={80 + Math.floor(i / 6) * 9} r="1.1" fill={color} stroke="none" />
        ))}
      {variant === 3 && [16, 30, 44, 58, 72].map(r => <path key={r} d={`M 100 ${150 - r} A ${r} ${r} 0 0 0 ${100 - r} 150`} />)}
    </g>
  </svg>
);

const BookFaces: React.FC<{ book: Book; fact: string; locked: boolean; ventureName: string }> = ({
  book,
  fact,
  locked,
  ventureName
}) => {
  const Icon = ICONS[book.stage];
  const { paper, ink, accent } = book.tone;
  return (
    <>
      <div className="library-face library-spine" style={{ background: paper, color: ink }}>
        <div className="flex h-full flex-col items-center justify-between" style={{ padding: `${sizeH(0.05)} 0` }}>
          <span className="flex flex-col items-center" style={{ gap: sizeH(0.02) }}>
            <span className="block h-px w-3/5" style={{ background: accent }} />
            <span className="font-mono" style={{ fontSize: sizeH(0.036) }}>
              {pad(book.no)}
            </span>
          </span>
          <span
            className="font-display leading-none whitespace-nowrap overflow-hidden [writing-mode:vertical-rl]"
            style={{ fontSize: sizeH(0.06), maxHeight: '68%' }}
          >
            {book.label}
          </span>
          <span style={{ color: accent, width: sizeH(0.07), height: sizeH(0.07) }}>
            <GenesisMark className="block w-full h-full" />
          </span>
        </div>
      </div>
      <div className="library-face library-cover" style={{ background: paper, color: ink }}>
        <Motif variant={book.no % 4} color={accent} />
        <div className="relative flex h-full flex-col" style={{ padding: '9% 9% 8%' }}>
          <div className="flex items-center justify-between" style={{ fontSize: sizeH(0.032) }}>
            <span className="inline-flex items-center gap-1 font-display" style={{ fontSize: sizeH(0.042) }}>
              <span style={{ color: accent }}>
                <GenesisMark className="block w-[1em] h-[1em]" />
              </span>
              Genesis
            </span>
            <span className="font-mono">No. {pad(book.no)}</span>
          </div>
          <p className="opacity-80" style={{ fontSize: sizeH(0.034), marginTop: '14%' }}>
            {book.group ?? 'Start here'}
          </p>
          <p className="font-display leading-[0.95]" style={{ fontSize: sizeH(0.092), marginTop: '3%' }}>
            {book.label}
          </p>
          <div className="mt-auto" style={{ fontSize: sizeH(0.034) }}>
            <span style={{ color: accent }}>
              <Icon className="block w-[1.4em] h-[1.4em]" />
            </span>
            {fact && <p className="mt-[6%] font-medium truncate">{fact}</p>}
            {locked && (
              <p className="mt-[4%] inline-flex items-center gap-1 font-medium">
                <Lock className="w-[1em] h-[1em]" aria-hidden="true" />
                Sign in to read
              </p>
            )}
            <p
              className="mt-[6%] pt-[5%] font-display truncate border-t"
              style={{ fontSize: sizeH(0.046), borderColor: `${ink}40` }}
            >
              {ventureName}
            </p>
          </div>
        </div>
        {/* The hinge and a lit glass edge. */}
        <span
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgb(0 0 0 / 0.22), transparent 7%), linear-gradient(115deg, rgb(255 255 255 / 0.22), transparent 38%)'
          }}
        />
      </div>
    </>
  );
};

/** A caption line that slides out of a mask as the next one slides in, in the direction of travel. */
const SWAP = {
  enter: (dir: number) => ({ y: dir >= 0 ? '105%' : '-105%' }),
  center: { y: '0%' },
  exit: (dir: number) => ({ y: dir >= 0 ? '-105%' : '105%' })
};
const Swap: React.FC<{ id: number; dir: number; children: React.ReactNode }> = ({ id, dir, children }) => (
  <div className="grid overflow-hidden">
    <AnimatePresence initial={false} custom={dir}>
      <motion.div
        key={id}
        custom={dir}
        variants={SWAP}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: 0.65, ease: motionTokens.ease }}
        className="[grid-area:1/1]"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  </div>
);

/** The chosen cover grows from the shelf to fill the screen, shows the chapter, then gives way to the page. */
const BookOpening: React.FC<{ book: Book; rect: DOMRect; onDone: () => void }> = ({ book, rect, onDone }) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useLayoutEffect(() => {
    const sheet = sheetRef.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      doneRef.current();
      return;
    }
    const from = `inset(${rect.top}px ${window.innerWidth - rect.right}px ${window.innerHeight - rect.bottom}px ${rect.left}px round 2px)`;
    sheet.style.transformOrigin = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
    const expand = sheet.animate(
      [
        { clipPath: from, transform: 'rotate(-4.5deg)' },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'rotate(0deg)' }
      ],
      { duration: 900, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
    );
    // Then the cloth fades to the app's own canvas, so the page arrives without a flash of colour.
    // The theme's canvas channels, opaque: body's own fill is see-through glass and would show the shelf.
    const canvas = `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim()})`;
    const settle = sheet.animate([{ backgroundColor: book.tone.paper }, { backgroundColor: canvas }], {
      duration: 320,
      delay: 1250,
      easing: 'ease-out',
      fill: 'forwards'
    });
    const fade = titleRef.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 1200, fill: 'forwards' });
    settle.onfinish = () => doneRef.current();
    return () => {
      expand.cancel();
      settle.cancel();
      fade.cancel();
    };
  }, [book, rect]);

  return (
    <div
      ref={sheetRef}
      role="status"
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ background: book.tone.paper, color: book.tone.ink }}
    >
      <motion.div
        ref={titleRef}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.6, ease: motionTokens.ease }}
        className="text-center"
      >
        <p className="font-mono text-sm">
          Book {book.no} of {N}
          {book.group ? ` · ${book.group}` : ''}
        </p>
        <h2 className="mt-4 font-display text-[clamp(2.6rem,6vw,5.5rem)] leading-none">{book.label}</h2>
        <p className="mt-5 mx-auto max-w-md text-base leading-relaxed">{MODULE_SUMMARIES[book.stage]}</p>
      </motion.div>
    </div>
  );
};

/** The workspace's home: the venture's pages as books on a shelf. Open one to read that page. */
export const VentureLibrary: React.FC = () => {
  const { venture, setStage, unreadNotificationCount } = useVenture();
  const { user } = useAuth();
  const ventureName = ventureDisplayName(venture.startupDetails, 'Your venture');

  const shelfRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLButtonElement>(null);
  const bookRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [{ active, dir }, setShown] = useState({ active: resumeAt, dir: 1 });
  const [opening, setOpening] = useState<{ index: number; rect: DOMRect } | null>(null);

  // What the frame loop reads and writes: s is where the shelf is, T where it is heading (in books).
  const sim = useRef({
    s: resumeAt + N,
    T: resumeAt + N,
    active: resumeAt,
    hover: -1,
    lifts: new Float64Array(TOTAL),
    H: 320,
    ws: 60,
    d: 180,
    gap: 10,
    width: 0,
    height: 0,
    left: 0,
    top: 0,
    mx: 0,
    my: 0,
    hasPointer: false,
    tiltX: 0,
    tiltY: 0,
    dragDown: false,
    dragging: false,
    dragged: false,
    dragStartX: 0,
    dragT0: 0,
    onCover: false,
    locked: false
  });

  const step = useCallback((delta: number) => {
    const st = sim.current;
    if (!st.locked) st.T = Math.round(st.T) + delta;
  }, []);

  const jumpTo = useCallback((index: number) => {
    const st = sim.current;
    if (st.locked) return;
    let delta = index - mod(Math.round(st.T), N);
    if (delta > N / 2) delta -= N;
    if (delta < -N / 2) delta += N;
    st.T = Math.round(st.T) + delta;
  }, []);

  const openBook = useCallback(() => {
    const st = sim.current;
    if (st.locked) return;
    st.T = Math.round(st.s);
    const index = mod(st.T, N);
    let front = 0;
    for (let v = 1; v < TOTAL; v++) if (Math.abs(wrapRel(v - st.s)) < Math.abs(wrapRel(front - st.s))) front = v;
    const cover = bookRefs.current[front]?.children[1];
    if (!cover) return;
    st.locked = true;
    resumeAt = index;
    setOpening({ index, rect: cover.getBoundingClientRect() });
  }, []);

  // Chrome does not hit-test the turned cover inside the 3D stack, so a click on it is found by position.
  const onShelfClick = useCallback(
    (e: React.MouseEvent) => {
      const st = sim.current;
      if (st.dragged || (e.target as HTMLElement).closest('button')) return;
      const box = e.currentTarget.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      if (Math.abs(dx) < 0.5 * st.d && Math.abs(dy) < 0.5 * st.H) openBook();
    },
    [openBook]
  );

  const onBookClick = useCallback(
    (v: number) => {
      const st = sim.current;
      if (st.dragged || st.locked) return;
      const r = wrapRel(v - st.s);
      if (Math.abs(r) < 0.5) openBook();
      else st.T = Math.round(st.s + r);
    },
    [openBook]
  );

  useEffect(() => {
    const st = sim.current;
    const shelf = shelfRef.current!;
    const stage = stageRef.current!;
    const ring = ringRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const measure = () => {
      const box = shelf.getBoundingClientRect();
      const narrow = window.innerWidth < 768;
      st.H = Math.max(150, Math.min(box.height - 72, window.innerWidth * (narrow ? 0.6 : 0.31)));
      st.ws = st.H * 0.19;
      st.d = st.H * 0.56;
      st.gap = st.H * 0.03;
      st.width = box.width;
      st.height = box.height;
      st.left = box.left;
      st.top = box.top;
      stage.style.setProperty('--H', `${st.H}px`);
      stage.style.setProperty('--ws', `${st.ws}px`);
      stage.style.setProperty('--d', `${st.d}px`);
    };
    measure();
    // shortcut: no ResizeObserver in jsdom, so tests rely on the window resize listener alone.
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    resize?.observe(shelf);
    window.addEventListener('resize', measure);

    let snap: number | undefined;
    const onWheel = (e: WheelEvent) => {
      if (st.locked) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      st.T += (delta / (st.ws + st.gap)) * 0.5;
      window.clearTimeout(snap);
      snap = window.setTimeout(() => (st.T = Math.round(st.T)), 160);
    };
    const onDown = (e: PointerEvent) => {
      if (st.locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      st.dragDown = true;
      st.dragging = false;
      st.dragged = false;
      st.dragStartX = e.clientX;
      st.dragT0 = st.T;
      window.clearTimeout(snap);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        st.mx = e.clientX;
        st.my = e.clientY;
        st.hasPointer = true;
      }
      if (!st.dragDown || st.locked) return;
      const dx = e.clientX - st.dragStartX;
      if (!st.dragging && Math.abs(dx) > 5) st.dragging = st.dragged = true;
      if (st.dragging) st.T = st.dragT0 - dx / (st.ws + st.gap);
    };
    const onUp = () => {
      if (!st.dragDown) return;
      st.dragDown = false;
      if (st.dragging) {
        st.dragging = false;
        st.T = Math.round(st.T);
        window.setTimeout(() => (st.dragged = false), 50);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (st.locked || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement;
      // Leave keys alone while the reader types, or uses a menu or dialog (Nova, the venture list).
      if (target.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        step(e.key === 'ArrowLeft' ? -1 : 1);
      } else if (e.key === 'Enter' && target === document.body) {
        e.preventDefault();
        openBook();
      }
    };
    shelf.addEventListener('wheel', onWheel, { passive: false });
    shelf.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKey);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const still = reduced.matches;
      const { H, ws, d, gap } = st;

      // 1. Spring the shelf toward its target.
      const ease = still ? 1 : 1 - Math.exp(-(st.dragging ? 18 : 5.2) * dt);
      st.s = Math.abs(st.T - st.s) < 1e-4 ? st.T : st.s + (st.T - st.s) * ease;
      // Keep the numbers small after many loops, shifting by whole loops so nothing moves.
      if (Math.abs(st.s - N) > 4 * N) {
        const shift = Math.round((st.s - N) / TOTAL) * TOTAL;
        st.s -= shift;
        st.T -= shift;
        st.dragT0 -= shift;
      }

      // 2. The caption and shelf tabs follow the book in front.
      const front = mod(Math.round(st.s), N);
      if (front !== st.active) {
        st.active = front;
        setShown({ active: front, dir: Math.sign(st.T - st.s) || 1 });
      }

      // 3. The book in front leans toward the pointer.
      const cx = st.left + st.width / 2;
      const cy = st.top + st.height / 2;
      const onCover =
        st.hasPointer &&
        !st.locked &&
        Math.abs(st.T - st.s) < 0.3 &&
        Math.abs(st.mx - cx) < 0.55 * d &&
        Math.abs(st.my - cy) < 0.55 * H;
      const tiltYTo = onCover ? ((st.mx - cx) / (0.55 * d)) * 9 : st.hasPointer ? ((st.mx - cx) / Math.max(1, st.width)) * 5 : 0;
      const tiltXTo = onCover ? -((st.my - cy) / (H / 2)) * 6 : 0;
      if (onCover !== st.onCover) {
        st.onCover = onCover;
        shelf.style.cursor = onCover ? 'pointer' : '';
      }
      const tiltEase = still ? 1 : 1 - Math.exp(-7 * dt);
      st.tiltY += (tiltYTo - st.tiltY) * tiltEase;
      st.tiltX += (tiltXTo - st.tiltX) * tiltEase;

      // 4. Place every book.
      const liftEase = still ? 1 : 1 - Math.exp(-12 * dt);
      const cull = st.width / 2 + 1.5 * d;
      const extra = d - ws + 1.6 * gap;
      for (let v = 0; v < TOTAL; v++) {
        const el = bookRefs.current[v];
        if (!el) continue;
        const r = wrapRel(v - st.s);
        const absR = Math.abs(r);
        const x = r * (ws + gap) + extra * spread(r);
        if (Math.abs(x) > cull) {
          el.style.visibility = 'hidden';
          st.lifts[v] = 0;
          continue;
        }
        el.style.visibility = 'visible';
        const liftTo = !st.locked && st.hover === v && absR > 0.5 ? 1 : 0;
        st.lifts[v] = Math.abs(liftTo - st.lifts[v]) < 1e-4 ? liftTo : st.lifts[v] + (liftTo - st.lifts[v]) * liftEase;

        const o = smoothstep(Math.max(0, 1 - absR)); // 1 for the book in front, 0 one place away
        const ty = -o * 0.025 * H - st.lifts[v] * 0.045 * H;
        el.style.transform =
          `translate3d(${x.toFixed(2)}px,${ty.toFixed(2)}px,${(o * 0.2 * H).toFixed(2)}px) ` +
          `rotateZ(${(-4.5 * o).toFixed(3)}deg) rotateX(${(st.tiltX * o).toFixed(3)}deg) rotateY(${(-90 * o + st.tiltY * o).toFixed(3)}deg)`;
        el.style.zIndex = String(Math.round(100 - absR * 4));
        (el.children[0] as HTMLElement).style.setProperty('--shade', (o * 0.55).toFixed(3));
        (el.children[1] as HTMLElement).style.setProperty('--shade', ((1 - o) * 0.5).toFixed(3));
      }

      // 5. The open button rests on the cover once the shelf settles.
      const scale = st.locked ? 0 : smoothstep(Math.max(0, 1 - Math.abs(st.T - st.s) * 3));
      ring.style.transform = `translate3d(${(st.width / 2 - 0.5 * d - 6).toFixed(1)}px,${(st.height / 2 + 0.36 * H).toFixed(1)}px,0) scale(${scale.toFixed(4)})`;
      ring.style.pointerEvents = scale > 0.5 ? 'auto' : 'none';

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(snap);
      resize?.disconnect();
      window.removeEventListener('resize', measure);
      shelf.removeEventListener('wheel', onWheel);
      shelf.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
    };
  }, [openBook, step]);

  const facts = useMemo(
    () => BOOKS.map(book => bookFact(book.stage, venture, unreadNotificationCount)),
    [venture, unreadNotificationCount]
  );
  const signedOut = !user;

  // Built once per venture, not on every caption change: 42 books with SVG covers.
  const shelfBooks = useMemo(
    () =>
      Array.from({ length: TOTAL }, (_, v) => {
        const i = v % N;
        return (
          <div
            key={v}
            ref={el => {
              bookRefs.current[v] = el;
            }}
            className="library-book cursor-pointer"
            onPointerEnter={() => (sim.current.hover = v)}
            onPointerLeave={() => {
              if (sim.current.hover === v) sim.current.hover = -1;
            }}
            onClick={() => onBookClick(v)}
          >
            <BookFaces
              book={BOOKS[i]}
              fact={facts[i]}
              locked={signedOut && ACCOUNT_ONLY.has(BOOKS[i].stage)}
              ventureName={ventureName}
            />
          </div>
        );
      }),
    [facts, signedOut, ventureName, onBookClick]
  );

  const book = BOOKS[active];
  const shelfOn = book.group ?? null;
  const locked = signedOut && ACCOUNT_ONLY.has(book.stage);
  const blurb = [MODULE_SUMMARIES[book.stage], facts[active]].filter(Boolean).join(' · ');

  return (
    <section aria-labelledby="library-title" className="relative flex h-[100svh] flex-col overflow-hidden select-none">
      <header className="relative z-30 shrink-0 h-16 flex items-center justify-between gap-3 px-4 sm:px-8">
        <GenesisLogo onClick={() => setStage('opening')} />
        <HeaderActions accountOnMobile />
      </header>

      <div className="relative z-20 shrink-0 flex flex-col items-center gap-4 px-4">
        <h1 id="library-title" className="sr-only">
          Library of {ventureName}
        </h1>
        <div className="w-72 max-w-full">
          <VentureSwitcher onNavigate={() => undefined} />
        </div>
        <nav
          aria-label="Shelves"
          className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-ink/10 bg-surface p-1"
        >
          {SHELVES.map(shelf => {
            const on = shelf.group === shelfOn;
            return (
              <button
                key={shelf.label}
                type="button"
                aria-pressed={on}
                onClick={() => jumpTo(shelf.group ? BOOKS.findIndex(b => b.group === shelf.group) : 0)}
                className="relative shrink-0 rounded-full px-2.5 sm:px-3.5 py-1.5 text-sm font-medium"
              >
                {on && (
                  <motion.span
                    layoutId="library-shelf-tab"
                    transition={{ duration: motionTokens.duration.slow, ease: motionTokens.ease }}
                    className="absolute inset-0 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <span className={`relative transition-colors ${on ? 'text-on-brand' : 'text-body hover:text-ink'}`}>
                  {shelf.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div ref={shelfRef} onClick={onShelfClick} className="library-shelf relative z-10 flex-1 min-h-[220px]">
        <div ref={stageRef} className="library-stage" aria-hidden="true">
          {shelfBooks}
        </div>
        <button
          ref={ringRef}
          type="button"
          onClick={openBook}
          aria-label={`Open ${book.label}`}
          className="absolute left-0 top-0 z-[200] -ml-[22px] -mt-[22px] flex h-11 w-11 items-center justify-center rounded-full border border-accent bg-canvas text-accent shadow-lg shadow-ink/10 transition-colors hover:bg-accent hover:text-on-brand"
          style={{ transform: 'scale(0)' }}
        >
          <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous book"
          className="absolute left-6 top-1/2 z-[200] -translate-y-1/2 hidden sm:flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-ink/5"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next book"
          className="absolute right-6 top-1/2 z-[200] -translate-y-1/2 hidden sm:flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-ink/5"
        >
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="shrink-0 px-6 pb-2 text-center" aria-hidden="true">
        <Swap id={active} dir={dir}>
          <p className="font-display text-3xl sm:text-4xl leading-tight text-ink">{book.label}</p>
        </Swap>
        <Swap id={active} dir={dir}>
          <p className="mt-1 text-sm text-muted">
            Book {book.no} of {N} · {book.group ?? 'Start here'}
            {locked && ' · Sign in to read'}
          </p>
        </Swap>
        <Swap id={active} dir={dir}>
          <p className="mx-auto mt-2 max-w-xl text-sm sm:text-base leading-relaxed text-body">{blurb}</p>
        </Swap>
      </div>
      <p className="sr-only" aria-live="polite">
        {book.label}. {blurb}
      </p>

      {/* Every book, for screen readers and keyboards: the shelf itself is a picture. */}
      <ul className="sr-only" aria-label="Books">
        {BOOKS.map((b, i) => (
          <li key={b.stage}>
            <button
              type="button"
              onClick={() => {
                resumeAt = i;
                setStage(b.stage);
              }}
            >
              Open {b.label}
            </button>
          </li>
        ))}
      </ul>

      <footer className="shrink-0 flex items-center gap-3 px-4 sm:px-8 pt-2 pb-6 text-xs text-muted">
        <SaveStatusBadge />
        <span className="hidden md:inline">Drag, scroll or use the arrow keys to browse. Press Enter or click a cover to open it.</span>
      </footer>

      {opening && (
        <BookOpening
          book={BOOKS[opening.index]}
          rect={opening.rect}
          onDone={() => setStage(BOOKS[opening.index].stage)}
        />
      )}
    </section>
  );
};
