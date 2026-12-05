import React from 'react';
import type { PlanArtKey, StepArtKey } from './content';

/*
 * Two-ink riso illustrations for the landing page, drawn as SVG. Ink A (--ia) is screened at 15°, ink B
 * (--ib) at 75°; the .la and .lb layers drift apart on hover (presswork.css). Patterns and the halftone
 * sphere come from the Presswork reference; the pictures are Genesis's own.
 */

/** Halftone screens for both inks. Every SVG passes its own prefix so pattern ids never collide. */
function HalftoneDefs({ prefix }: { prefix: string }) {
  const screen = (id: string, r: number, ink: string, angle: number) => (
    <pattern id={`${prefix}${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
      <circle cx="3" cy="3" r={r} fill={ink} />
    </pattern>
  );
  return (
    <defs>
      {screen('a1', 1.0, 'var(--ia)', 15)}
      {screen('a2', 1.8, 'var(--ia)', 15)}
      {screen('a3', 2.6, 'var(--ia)', 15)}
      {screen('b1', 1.1, 'var(--ib)', 75)}
      {screen('b2', 1.9, 'var(--ib)', 75)}
      {screen('b3', 2.7, 'var(--ib)', 75)}
    </defs>
  );
}

const MONO: React.CSSProperties = { fontFamily: 'var(--font-mono)' };

const Label: React.FC<{ x: number; y: number; children: string; ink?: string }> = ({ x, y, children, ink = 'var(--fg)' }) => (
  <text x={x} y={y} style={MONO} fontSize="9" fill={ink} letterSpacing="1.3">
    {children}
  </text>
);

export function InkSwatchSvg({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 38 24" aria-hidden="true">
      <circle cx="14" cy="12" r="10" fill={a} />
      <circle cx="24" cy="12" r="10" fill={b} style={{ mixBlendMode: 'multiply' }} />
    </svg>
  );
}

export function StepArtwork({ kind, prefix }: { kind: StepArtKey; prefix: string }) {
  const u = (id: string) => `url(#${prefix}${id})`;
  if (kind === 'idea') {
    return (
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <HalftoneDefs prefix={prefix} />
        <g className="la">
          <path d="M44 30h108a14 14 0 0 1 14 14v46a14 14 0 0 1-14 14H82l-24 20 4-20H44a14 14 0 0 1-14-14V44a14 14 0 0 1 14-14z" fill={u('a1')} stroke="var(--ia)" strokeWidth="2" />
          <rect x="46" y="50" width="92" height="5" fill="var(--ia)" />
          <rect x="46" y="62" width="70" height="5" fill="var(--ia)" />
          <rect x="46" y="74" width="82" height="5" fill="var(--ia)" />
        </g>
        <g className="lb">
          <circle cx="182" cy="56" r="30" fill={u('b2')} />
          <path d="M182 14v10M214 24l-7 7M224 56h-10M150 24l7 7" stroke="var(--ib)" strokeWidth="3" strokeLinecap="round" />
        </g>
        <Label x={14} y={142}>IN YOUR OWN WORDS</Label>
      </svg>
    );
  }
  if (kind === 'build') {
    return (
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <HalftoneDefs prefix={prefix} />
        <g className="la">
          <rect x="44" y="44" width="116" height="82" fill={u('a2')} stroke="var(--ia)" strokeWidth="2" />
          <rect x="58" y="30" width="116" height="82" fill="var(--sheet)" stroke="var(--ia)" strokeWidth="2" />
          <rect x="70" y="42" width="56" height="5" fill="var(--ia)" />
          <rect x="70" y="52" width="36" height="3" fill="var(--ia)" />
        </g>
        <g className="lb">
          <rect x="76" y="80" width="12" height="22" fill={u('b3')} />
          <rect x="94" y="70" width="12" height="32" fill={u('b3')} />
          <rect x="112" y="60" width="12" height="42" fill={u('b3')} />
          <rect x="130" y="50" width="12" height="52" fill="var(--ib)" />
          <rect x="64" y="24" width="116" height="82" fill="none" stroke="var(--ib)" strokeWidth="2" />
        </g>
        <Label x={14} y={142}>6 PARTS · 1 PLAN</Label>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <HalftoneDefs prefix={prefix} />
      <g className="la">
        <path d="M46 116a74 74 0 0 1 148 0z" fill={u('a1')} stroke="var(--ia)" strokeWidth="2" />
        {Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI * (1 - i / 8);
          return (
            <line
              key={i}
              x1={120 + Math.cos(a) * 58}
              y1={116 - Math.sin(a) * 58}
              x2={120 + Math.cos(a) * 70}
              y2={116 - Math.sin(a) * 70}
              stroke="var(--ia)"
              strokeWidth="3"
            />
          );
        })}
      </g>
      <g className="lb">
        <path d="M120 116L168 70" stroke="var(--ib)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="120" cy="116" r="9" fill="var(--ib)" />
        <circle cx="188" cy="36" r="16" fill={u('b2')} />
      </g>
      <Label x={14} y={142}>DAY 1 TO DAY 90</Label>
    </svg>
  );
}

const PLAN_ALT: Record<PlanArtKey, string> = {
  market: 'Market analysis: three nested circles for total, serviceable and reachable market, with a launch pin',
  competitor: 'Competitor map: peers as dots on a two-by-two grid, your position in the open corner',
  business: 'Business model: buyer, value and revenue blocks joined by an arrow',
  financial: 'Financial scenarios: cash bars with three forecast lines',
  decisions: 'Risk radar: eleven risk areas plotted as a filled shape',
  roadmap: 'Roadmap: a winding path from week one to week thirteen with milestones'
};

export function PlanArtwork({ art, prefix }: { art: PlanArtKey; prefix: string }) {
  const u = (id: string) => `url(#${prefix}${id})`;
  let a: React.ReactNode;
  let b: React.ReactNode;
  let label = '';

  if (art === 'market') {
    a = (
      <>
        <circle cx="112" cy="150" r="92" fill={u('a1')} stroke="var(--ia)" strokeWidth="2" />
        <circle cx="112" cy="150" r="62" fill={u('a2')} stroke="var(--ia)" strokeWidth="2" />
        <circle cx="112" cy="150" r="32" fill={u('a3')} stroke="var(--ia)" strokeWidth="2" />
      </>
    );
    b = (
      <>
        <path d="M168 70c0-16 26-16 26 0 0 14-13 30-13 30s-13-16-13-30z" fill="var(--ib)" />
        <circle cx="181" cy="72" r="5" fill="var(--sheet)" />
        <circle cx="150" cy="168" r="44" fill={u('b1')} />
      </>
    );
    label = 'TAM / SAM / SOM';
  } else if (art === 'competitor') {
    const peers = [
      [56, 92], [80, 120], [64, 168], [100, 76], [92, 196], [122, 150], [70, 226], [112, 112], [136, 214]
    ];
    a = (
      <>
        <path d="M120 40v220M24 150h192" stroke="var(--ia)" strokeWidth="2" />
        {peers.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="9" fill={u('a3')} stroke="var(--ia)" strokeWidth="1.5" />
        ))}
      </>
    );
    b = (
      <>
        <circle cx="176" cy="92" r="20" fill="var(--ib)" />
        <circle cx="176" cy="92" r="34" fill="none" stroke="var(--ib)" strokeWidth="2" strokeDasharray="5 5" />
        <rect x="150" y="236" width="66" height="6" fill="var(--ib)" />
      </>
    );
    label = 'PEERS · GAP · YOU';
  } else if (art === 'business') {
    a = (
      <>
        <rect x="24" y="52" width="88" height="92" fill={u('a1')} stroke="var(--ia)" strokeWidth="2" />
        <rect x="128" y="52" width="88" height="92" fill={u('a2')} stroke="var(--ia)" strokeWidth="2" />
        <rect x="24" y="160" width="192" height="80" fill={u('a1')} stroke="var(--ia)" strokeWidth="2" />
        <rect x="36" y="64" width="44" height="5" fill="var(--ia)" />
        <rect x="140" y="64" width="44" height="5" fill="var(--ia)" />
        <rect x="36" y="172" width="60" height="5" fill="var(--ia)" />
      </>
    );
    b = (
      <>
        <path d="M68 116c40 0 30-44 104-30M172 116c0 50-60 40-60 84" fill="none" stroke="var(--ib)" strokeWidth="4" strokeLinecap="round" />
        <path d="M164 78l12 8-12 8z" fill="var(--ib)" />
        <circle cx="112" cy="206" r="16" fill={u('b2')} />
      </>
    );
    label = 'BUYER → VALUE → REVENUE';
  } else if (art === 'financial') {
    const bars = [70, 96, 84, 120, 138, 162, 176];
    a = (
      <>
        <path d="M24 250h196" stroke="var(--ia)" strokeWidth="2" />
        {bars.map((h, i) => (
          <rect key={i} x={30 + i * 27} y={250 - h} width="18" height={h} fill={u(i % 2 ? 'a2' : 'a3')} stroke="var(--ia)" strokeWidth="1.2" />
        ))}
      </>
    );
    b = (
      <>
        <path d="M36 190L210 52" stroke="var(--ib)" strokeWidth="3.5" fill="none" />
        <path d="M36 190L210 104" stroke="var(--ib)" strokeWidth="3" strokeDasharray="7 6" fill="none" />
        <path d="M36 190L210 160" stroke="var(--ib)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" fill="none" />
        <circle cx="210" cy="52" r="7" fill="var(--ib)" />
      </>
    );
    label = '12–24 MO · 3 SCENARIOS';
  } else if (art === 'decisions') {
    const n = 11;
    const at = (i: number, r: number) => {
      const t = (i / n) * Math.PI * 2 - Math.PI / 2;
      return `${(120 + Math.cos(t) * r).toFixed(1)},${(148 + Math.sin(t) * r).toFixed(1)}`;
    };
    const ring = (r: number) => Array.from({ length: n }, (_, i) => at(i, r)).join(' ');
    const scores = [0.8, 0.45, 0.65, 0.3, 0.9, 0.55, 0.4, 0.7, 0.35, 0.6, 0.5];
    a = (
      <>
        <polygon points={ring(96)} fill={u('a1')} stroke="var(--ia)" strokeWidth="2" />
        <polygon points={ring(64)} fill="none" stroke="var(--ia)" strokeWidth="1.2" />
        <polygon points={ring(32)} fill="none" stroke="var(--ia)" strokeWidth="1.2" />
        {Array.from({ length: n }, (_, i) => (
          <polyline key={i} points={`120,148 ${at(i, 96)}`} stroke="var(--ia)" strokeWidth="1" />
        ))}
      </>
    );
    b = <polygon points={scores.map((s, i) => at(i, 96 * s)).join(' ')} fill={u('b2')} stroke="var(--ib)" strokeWidth="2.5" />;
    label = '11 RISK AREAS';
  } else {
    a = (
      <>
        <path d="M36 248C36 196 204 214 204 160S40 140 40 96 180 66 196 40" fill="none" stroke="var(--ia)" strokeWidth="14" strokeLinecap="round" opacity="0.25" />
        <path d="M36 248C36 196 204 214 204 160S40 140 40 96 180 66 196 40" fill="none" stroke="var(--ia)" strokeWidth="2.5" strokeDasharray="8 7" />
      </>
    );
    b = (
      <>
        {[[36, 248], [146, 196], [118, 146], [54, 104], [196, 40]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 4 ? 12 : 8} fill={i === 4 ? 'var(--ib)' : u('b3')} stroke="var(--ib)" strokeWidth="2" />
        ))}
        <path d="M196 40V12l22 8-22 8" fill="var(--ib)" stroke="var(--ib)" strokeWidth="2" strokeLinejoin="round" />
      </>
    );
    label = 'WEEK 1 ··· WEEK 13';
  }

  return (
    <svg viewBox="0 0 240 300" role="img" aria-label={PLAN_ALT[art]} preserveAspectRatio="xMidYMid slice">
      <HalftoneDefs prefix={prefix} />
      <rect width="240" height="300" fill="var(--sheet)" />
      <g className="la">{a}</g>
      <g className="lb">{b}</g>
      <Label x={18} y={284} ink="var(--ia)">{label}</Label>
    </svg>
  );
}

/** A two-ink halftone sphere: each ink's dots grow where its light falls away. */
function sphereDots(cx: number, cy: number, radius: number) {
  const out: Array<{ x: number; y: number; r: number }> = [];
  for (let row = -2; row < 36; row++) {
    for (let col = -2; col < 32; col++) {
      const px = col * 14 + (row % 2 ? 7 : 0);
      const py = row * 14;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const nz = Math.sqrt(1 - (dist / radius) ** 2);
      const light = Math.max(0, ((-dx * 0.5 - dy * 0.7) / radius) * 0.6 + nz * 0.55);
      const r = 14 * 0.56 * Math.sqrt(Math.min(1, Math.max(0.04, 1 - light)));
      if (r >= 0.5) out.push({ x: px, y: py, r });
    }
  }
  return out;
}

const ORANGE_DOTS = sphereDots(210, 476 * 0.42, 420 * 0.36);
const BLUE_DOTS = sphereDots(420 * 0.46, 476 * 0.4, 420 * 0.36);

export function HalftoneSlabSvg() {
  return (
    <svg viewBox="0 0 420 476" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className="gb" fill="var(--orange)" transform="translate(16 10) rotate(75 210 238)">
        {ORANGE_DOTS.map((d, i) => (
          <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(2)} />
        ))}
      </g>
      <g className="gb" fill="var(--blue)" transform="rotate(15 210 238)">
        {BLUE_DOTS.map((d, i) => (
          <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(2)} />
        ))}
      </g>
      <rect x="14" y="442" width="126" height="8" fill="var(--blue)" />
      <rect x="17" y="445" width="126" height="8" fill="var(--orange)" style={{ mixBlendMode: 'multiply' }} />
    </svg>
  );
}
