import React from 'react';
import type { ProductArtKey, StepArtKey } from '../data/content';

/**
 * Shared halftone screen patterns for Ink A (--ia at 15 deg) and Ink B (--ib at 75 deg).
 * Every product & step SVG uses a unique prefix so pattern IDs never collide across the DOM.
 */
function HalftoneDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      <pattern
        id={`${prefix}a1`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(15)"
      >
        <circle cx="3" cy="3" r="1.0" fill="var(--ia)" />
      </pattern>
      <pattern
        id={`${prefix}a2`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(15)"
      >
        <circle cx="3" cy="3" r="1.8" fill="var(--ia)" />
      </pattern>
      <pattern
        id={`${prefix}a3`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(15)"
      >
        <circle cx="3" cy="3" r="2.6" fill="var(--ia)" />
      </pattern>
      <pattern
        id={`${prefix}b1`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(75)"
      >
        <circle cx="3" cy="3" r="1.1" fill="var(--ib)" />
      </pattern>
      <pattern
        id={`${prefix}b2`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(75)"
      >
        <circle cx="3" cy="3" r="1.9" fill="var(--ib)" />
      </pattern>
      <pattern
        id={`${prefix}b3`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(75)"
      >
        <circle cx="3" cy="3" r="2.7" fill="var(--ib)" />
      </pattern>
    </defs>
  );
}

const MONO_STYLE: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const DISPLAY_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 800,
};

export function InkSwatchSvg({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 38 24" aria-hidden="true">
      <circle cx="14" cy="12" r="10" fill={a} />
      <circle
        cx="24"
        cy="12"
        r="10"
        fill={b}
        style={{ mixBlendMode: 'multiply' }}
      />
    </svg>
  );
}

export function StepArtwork({
  kind,
  prefix,
}: {
  kind: StepArtKey;
  prefix: string;
}) {
  if (kind === 'split') {
    return (
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <HalftoneDefs prefix={prefix} />
        <g className="la">
          <circle
            cx="96"
            cy="76"
            r="44"
            fill={`url(#${prefix}a2)`}
            stroke="var(--ia)"
            strokeWidth="2"
          />
          <rect x="40" y="128" width="64" height="5" fill="var(--ia)" />
        </g>
        <g className="lb">
          <circle
            cx="136"
            cy="76"
            r="44"
            fill={`url(#${prefix}b2)`}
            stroke="var(--ib)"
            strokeWidth="2"
          />
          <rect x="136" y="128" width="64" height="5" fill="var(--ib)" />
        </g>
        <text
          x="14"
          y="20"
          style={MONO_STYLE}
          fontSize="9"
          fill="var(--fg)"
          letterSpacing="1.2"
        >
          LAYER 1 + LAYER 2
        </text>
      </svg>
    );
  }

  if (kind === 'drum') {
    const dots: Array<{ x: number; y: number }> = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 12; col++) {
        dots.push({ x: 40 + col * 15, y: 46 + row * 16 });
      }
    }
    return (
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <HalftoneDefs prefix={prefix} />
        <rect
          x="46"
          y="28"
          width="148"
          height="84"
          rx="42"
          ry="42"
          fill="var(--sheet)"
          stroke="var(--fg)"
          strokeWidth="2"
        />
        <clipPath id={`${prefix}clip`}>
          <rect x="48" y="30" width="144" height="80" rx="40" ry="40" />
        </clipPath>
        <g className="la" clipPath={`url(#${prefix}clip)`}>
          <g className="spin">
            {dots.map((d, idx) => (
              <circle key={idx} cx={d.x} cy={d.y} r="2.2" fill="var(--ib)" />
            ))}
          </g>
        </g>
        <path d="M20 128 H220" stroke="var(--fg)" strokeWidth="2" />
        <path
          d="M70 118 v10 M110 118 v14 M150 118 v8 M178 118 v12"
          stroke="var(--ia)"
          strokeWidth="3"
          strokeLinecap="round"
          className="drip"
        />
        <text
          x="14"
          y="20"
          style={MONO_STYLE}
          fontSize="9"
          fill="var(--fg)"
          letterSpacing="1.2"
        >
          MASTER ON THE DRUM
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <HalftoneDefs prefix={prefix} />
      <rect x="22" y="100" width="196" height="12" fill="var(--fg)" />
      <rect
        x="34"
        y="62"
        width="76"
        height="34"
        fill="var(--sheet)"
        stroke="var(--fg)"
        strokeWidth="1.5"
        transform="rotate(-3 72 79)"
      />
      <g className="la">
        <rect
          x="34"
          y="62"
          width="76"
          height="34"
          fill={`url(#${prefix}a2)`}
          transform="rotate(-3 72 79)"
        />
      </g>
      <rect
        x="128"
        y="62"
        width="76"
        height="34"
        fill="var(--sheet)"
        stroke="var(--fg)"
        strokeWidth="1.5"
      />
      <g className="la">
        <rect x="128" y="62" width="76" height="34" fill={`url(#${prefix}a2)`} />
      </g>
      <g className="lb">
        <rect x="131" y="64" width="76" height="34" fill={`url(#${prefix}b3)`} />
      </g>
      <path
        d="M114 79 h10 m-4 -4 l4 4 l-4 4"
        stroke="var(--fg)"
        strokeWidth="2"
        fill="none"
      />
      <text
        x="14"
        y="20"
        style={MONO_STYLE}
        fontSize="9"
        fill="var(--fg)"
        letterSpacing="1.2"
      >
        PASS 1 → REST → PASS 2
      </text>
    </svg>
  );
}

export function ProductArtwork({
  art,
  prefix,
}: {
  art: ProductArtKey;
  prefix: string;
}) {
  if (art === 'poster') {
    const angles = Array.from({ length: 8 }, (_, n) => (n * 360) / 8 + 8);
    return (
      <svg
        viewBox="0 0 240 300"
        role="img"
        aria-label="Bloom poster: a halftone flower printed in two inks"
        preserveAspectRatio="xMidYMid slice"
      >
        <HalftoneDefs prefix={prefix} />
        <rect width="240" height="300" fill="var(--sheet)" />
        <g className="la">
          <path
            d="M120 158 C114 198 128 228 120 262"
            fill="none"
            stroke="var(--ia)"
            strokeWidth="3.4"
          />
          {angles.map((deg, idx) => (
            <ellipse
              key={deg}
              cx="120"
              cy="92"
              rx="21"
              ry="46"
              transform={`rotate(${deg} 120 138)`}
              fill={`url(#${prefix}a${idx % 2 ? 2 : 3})`}
              stroke="var(--ia)"
              strokeWidth="1.3"
            />
          ))}
          <circle
            cx="120"
            cy="138"
            r="14"
            fill="var(--sheet)"
            stroke="var(--ia)"
            strokeWidth="2"
          />
          <circle cx="120" cy="138" r="8" fill={`url(#${prefix}a3)`} />
          <text
            x="18"
            y="284"
            style={MONO_STYLE}
            fontSize="9"
            fill="var(--ia)"
            letterSpacing="1.5"
          >
            BLOOM / A3 / 1 OF 300
          </text>
        </g>
        <g className="lb">
          <circle cx="162" cy="76" r="52" fill={`url(#${prefix}b2)`} />
          {angles.map((deg) => (
            <ellipse
              key={deg}
              cx="120"
              cy="92"
              rx="21"
              ry="46"
              transform={`rotate(${deg} 120 138)`}
              fill="none"
              stroke="var(--ib)"
              strokeWidth="2"
            />
          ))}
          <rect x="18" y="20" width="62" height="6" fill="var(--ib)" />
          <rect x="18" y="31" width="38" height="3" fill="var(--ib)" />
        </g>
      </svg>
    );
  }

  if (art === 'notebook') {
    const gridDots: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 8; c++) {
        gridDots.push({ x: 70 + c * 14, y: 176 + r * 14 });
      }
    }
    return (
      <svg
        viewBox="0 0 240 300"
        role="img"
        aria-label="Dot-grid notebook cover in two inks"
        preserveAspectRatio="xMidYMid slice"
      >
        <HalftoneDefs prefix={prefix} />
        <rect width="240" height="300" fill="var(--sheet)" />
        <g transform="rotate(-5 120 150)">
          <rect
            x="46"
            y="34"
            width="150"
            height="236"
            fill="var(--sheet)"
            stroke="var(--fg)"
            strokeWidth="1.5"
          />
          <g className="la">
            <rect x="46" y="34" width="14" height="236" fill="var(--ia)" />
            <rect x="60" y="34" width="136" height="34" fill={`url(#${prefix}a1)`} />
            <rect x="60" y="68" width="136" height="34" fill={`url(#${prefix}a2)`} />
            <rect x="60" y="102" width="136" height="34" fill={`url(#${prefix}a3)`} />
            <rect
              x="76"
              y="148"
              width="104"
              height="48"
              fill="var(--sheet)"
              stroke="var(--ia)"
              strokeWidth="2"
            />
            <text x="86" y="170" style={DISPLAY_STYLE} fontSize="19" fill="var(--ia)">
              DOT GRID
            </text>
            <text
              x="86"
              y="186"
              style={MONO_STYLE}
              fontSize="8.5"
              fill="var(--ia)"
              letterSpacing="1"
            >
              A5 · 48 PAGES
            </text>
          </g>
          <g className="lb">
            <circle cx="152" cy="100" r="30" fill="var(--ib)" />
            {gridDots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r="1.4" fill="var(--ib)" />
            ))}
            <rect x="76" y="238" width="60" height="5" fill="var(--ib)" />
          </g>
        </g>
      </svg>
    );
  }

  if (art === 'cards') {
    return (
      <svg
        viewBox="0 0 240 300"
        role="img"
        aria-label="Three greeting cards in two inks: hills, a moon and a kettle"
        preserveAspectRatio="xMidYMid slice"
      >
        <HalftoneDefs prefix={prefix} />
        <rect width="240" height="300" fill="var(--sheet)" />
        {/* Card 1: Hills & Sun */}
        <g transform="rotate(-11 80 132)">
          <rect
            x="28"
            y="62"
            width="104"
            height="140"
            fill="var(--sheet)"
            stroke="var(--fg)"
            strokeWidth="1.2"
          />
          <g className="la">
            <path
              d="M28 172 q26 -42 52 -8 t52 -12 V202 H28Z"
              fill={`url(#${prefix}a2)`}
            />
            <path
              d="M28 188 q30 -26 60 -4 t44 0 V202 H28Z"
              fill="var(--ia)"
            />
          </g>
          <g className="lb">
            <circle cx="96" cy="100" r="22" fill="var(--ib)" />
          </g>
        </g>
        {/* Card 2: Moon & Stars */}
        <g transform="rotate(2 120 110)">
          <rect
            x="68"
            y="40"
            width="104"
            height="140"
            fill="var(--sheet)"
            stroke="var(--fg)"
            strokeWidth="1.2"
          />
          <g className="la">
            <circle cx="120" cy="96" r="26" fill="var(--ia)" />
            <circle cx="130" cy="88" r="22" fill="var(--sheet)" />
          </g>
          <g className="lb">
            <path
              d="M90 150 l4 -9 l4 9 l-9 -5.5 h10Z M130 160 l3 -7 l3 7 l-7 -4 h8Z M152 144 l3 -7 l3 7 l-7 -4 h8Z"
              fill="var(--ib)"
            />
            <rect x="82" y="168" width="76" height="4" fill="var(--ib)" />
          </g>
        </g>
        {/* Card 3: Kettle */}
        <g transform="rotate(13 160 144)">
          <rect
            x="108"
            y="74"
            width="104"
            height="140"
            fill="var(--sheet)"
            stroke="var(--fg)"
            strokeWidth="1.2"
          />
          <g className="la">
            <path d="M144 160 h36 v26 h-36z" fill={`url(#${prefix}a3)`} />
            <path
              d="M180 168 q14 2 0 14"
              fill="none"
              stroke="var(--ia)"
              strokeWidth="3"
            />
            <rect x="146" y="154" width="32" height="6" fill="var(--ia)" />
          </g>
          <g className="lb">
            <path
              d="M150 140 q-6 -10 0 -18 M162 140 q-6 -10 0 -18 M174 140 q-6 -10 0 -18"
              fill="none"
              stroke="var(--ib)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        </g>
        <text
          x="18"
          y="284"
          style={MONO_STYLE}
          fontSize="9"
          fill="var(--ia)"
          className="la"
          letterSpacing="1.5"
        >
          SIX SCENES / BLANK INSIDE
        </text>
      </svg>
    );
  }

  if (art === 'stickers') {
    const items = Array.from({ length: 12 }, (_, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      return {
        idx,
        cx: 46 + col * 74,
        cy: 52 + row * 62,
        shape: idx % 6,
        swap: idx % 2 === 1,
      };
    });

    return (
      <svg
        viewBox="0 0 240 300"
        role="img"
        aria-label="A sheet of twelve stickers printed in two inks"
        preserveAspectRatio="xMidYMid slice"
      >
        <HalftoneDefs prefix={prefix} />
        <rect width="240" height="300" fill="var(--sheet)" />
        {items.map(({ idx, cx, cy, shape, swap }) => {
          const primaryInk = swap ? 'var(--ib)' : 'var(--ia)';
          const secondaryInk = swap ? 'var(--ia)' : 'var(--ib)';
          const pat2 = `url(#${prefix}${swap ? 'b' : 'a'}2)`;
          const pat3 = `url(#${prefix}${swap ? 'b' : 'a'}3)`;
          const mainCls = swap ? 'lb' : 'la';
          const altCls = swap ? 'la' : 'lb';

          if (shape === 0) {
            return (
              <React.Fragment key={idx}>
                <g className={mainCls}>
                  <circle cx={cx} cy={cy} r="22" fill={primaryInk} />
                  <circle cx={cx - 8} cy={cy - 5} r="3" fill="var(--sheet)" />
                  <circle cx={cx + 8} cy={cy - 5} r="3" fill="var(--sheet)" />
                  <path
                    d={`M${cx - 10} ${cy + 6} q10 10 20 0`}
                    stroke="var(--sheet)"
                    strokeWidth="2.4"
                    fill="none"
                  />
                </g>
                <g className={altCls}>
                  <circle
                    cx={cx + 2}
                    cy={cy + 2}
                    r="22"
                    fill="none"
                    stroke={secondaryInk}
                    strokeWidth="2"
                  />
                </g>
              </React.Fragment>
            );
          }
          if (shape === 1) {
            return (
              <React.Fragment key={idx}>
                <g className={mainCls}>
                  <path
                    d={`M${cx} ${cy - 24} l7 16 l17 2 l-13 11 l4 17 l-15 -9 l-15 9 l4 -17 l-13 -11 l17 -2z`}
                    fill={pat3}
                    stroke={primaryInk}
                    strokeWidth="1.5"
                  />
                </g>
                <g className={altCls}>
                  <circle cx={cx} cy={cy} r="8" fill={secondaryInk} />
                </g>
              </React.Fragment>
            );
          }
          if (shape === 2) {
            return (
              <React.Fragment key={idx}>
                <g className={mainCls}>
                  <path
                    d={`M${cx - 20} ${cy + 12} a12 12 0 0 1 4 -23 a16 16 0 0 1 30 2 a11 11 0 0 1 -2 21z`}
                    fill={pat2}
                    stroke={primaryInk}
                    strokeWidth="1.5"
                  />
                </g>
                <g className={altCls}>
                  <path
                    d={`M${cx - 14} ${cy + 20} v7 M${cx} ${cy + 20} v10 M${cx + 12} ${cy + 20} v7`}
                    stroke={secondaryInk}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              </React.Fragment>
            );
          }
          if (shape === 3) {
            return (
              <React.Fragment key={idx}>
                <g className={mainCls}>
                  <path
                    d={`M${cx + 4} ${cy - 26} l-18 28 h13 l-5 24 l22 -32 h-14z`}
                    fill={primaryInk}
                  />
                </g>
                <g className={altCls}>
                  <path
                    d={`M${cx + 8} ${cy - 22} l-18 28 h13 l-5 24 l22 -32 h-14z`}
                    fill="none"
                    stroke={secondaryInk}
                    strokeWidth="2"
                  />
                </g>
              </React.Fragment>
            );
          }
          if (shape === 4) {
            return (
              <React.Fragment key={idx}>
                <g className={mainCls}>
                  <path
                    d={`M${cx} ${cy + 20} c-30 -18 -26 -40 -10 -40 c8 0 10 6 10 8 c0 -2 2 -8 10 -8 c16 0 20 22 -10 40z`}
                    fill={pat3}
                    stroke={primaryInk}
                    strokeWidth="1.5"
                  />
                </g>
                <g className={altCls}>
                  <circle cx={cx - 6} cy={cy - 8} r="4" fill={secondaryInk} />
                </g>
              </React.Fragment>
            );
          }
          return (
            <React.Fragment key={idx}>
              <g className={mainCls}>
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx="26"
                  ry="14"
                  fill="var(--sheet)"
                  stroke={primaryInk}
                  strokeWidth="2.4"
                />
                <circle cx={cx} cy={cy} r="9" fill={primaryInk} />
              </g>
              <g className={altCls}>
                <circle cx={cx + 3} cy={cy + 2} r="4" fill={secondaryInk} />
                <path
                  d={`M${cx - 26} ${cy - 22} l8 8 M${cx} ${cy - 28} v10 M${cx + 26} ${cy - 22} l-8 8`}
                  stroke={secondaryInk}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>
            </React.Fragment>
          );
        })}
      </svg>
    );
  }

  if (art === 'zine') {
    const rings = [1, 2, 3, 4, 5];
    return (
      <svg
        viewBox="0 0 240 300"
        role="img"
        aria-label="Zine cover: a registration target printed twice, slightly off"
        preserveAspectRatio="xMidYMid slice"
      >
        <HalftoneDefs prefix={prefix} />
        <rect width="240" height="300" fill="var(--sheet)" />
        <g className="la">
          {rings.map((t) => (
            <circle
              key={t}
              cx="120"
              cy="104"
              r={t * 15}
              fill="none"
              stroke="var(--ia)"
              strokeWidth={t % 2 ? 3 : 1.4}
            />
          ))}
          <path d="M120 22 V186 M38 104 H202" stroke="var(--ia)" strokeWidth="1.2" />
          <text
            x="18"
            y="224"
            style={DISPLAY_STYLE}
            fontSize="27"
            fill="var(--ia)"
            letterSpacing="-0.5"
          >
            HOW TO
          </text>
          <text
            x="18"
            y="252"
            style={DISPLAY_STYLE}
            fontSize="27"
            fill="var(--ia)"
            letterSpacing="-0.5"
          >
            MISREGISTER
          </text>
          <text
            x="18"
            y="278"
            style={MONO_STYLE}
            fontSize="9"
            fill="var(--ia)"
            letterSpacing="1.5"
          >
            THE OVERPRINT ZINE / NO. 2
          </text>
        </g>
        <g className="lb">
          {rings.map((t) => (
            <circle
              key={t}
              cx="120"
              cy="104"
              r={t * 15}
              fill="none"
              stroke="var(--ib)"
              strokeWidth={t % 2 ? 3 : 1.4}
            />
          ))}
          <circle cx="120" cy="104" r="9" fill="var(--ib)" />
          <rect x="18" y="232" width="204" height="9" fill="var(--ib)" opacity="0.85" />
        </g>
      </svg>
    );
  }

  // Desk Calendar 2027
  const days: Array<{ day: number; x: number; y: number }> = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 7; c++) {
      const day = r * 7 + c - 1;
      if (day >= 1 && day <= 31) {
        days.push({ day, x: 42 + c * 26, y: 150 + r * 24 });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 240 300"
      role="img"
      aria-label="Desk calendar page in two inks, one date circled"
      preserveAspectRatio="xMidYMid slice"
    >
      <HalftoneDefs prefix={prefix} />
      <rect width="240" height="300" fill="var(--sheet)" />
      <g>
        <path
          d="M30 40 H210 L226 262 H14Z"
          fill="var(--sheet)"
          stroke="var(--fg)"
          strokeWidth="1.4"
        />
        <g className="la">
          <path d="M30 40 H210 L212 72 H28Z" fill={`url(#${prefix}a3)`} />
          <text
            x="120"
            y="108"
            style={DISPLAY_STYLE}
            fontSize="26"
            fill="var(--ia)"
            textAnchor="middle"
          >
            JANUARY
          </text>
          {days.map(({ day, x, y }) => (
            <text
              key={day}
              x={x}
              y={y}
              style={MONO_STYLE}
              fontSize="10"
              fill="var(--ia)"
              textAnchor="middle"
            >
              {day}
            </text>
          ))}
          <text
            x="214"
            y="290"
            style={MONO_STYLE}
            fontSize="9"
            fill="var(--ia)"
            textAnchor="end"
            letterSpacing="1.5"
          >
            2027
          </text>
        </g>
        <g className="lb">
          <circle
            cx={42 + 4 * 26}
            cy="170"
            r="13"
            fill="none"
            stroke="var(--ib)"
            strokeWidth="2.4"
          />
          <path d="M32 82 H208" stroke="var(--ib)" strokeWidth="3" />
          <circle cx="198" cy="56" r="9" fill="var(--ib)" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Procedural two-ink halftone sphere slab for the Studio section.
 */
function buildHalftoneSphereDots(
  cx: number,
  cy: number,
  radius: number
): Array<{ x: number; y: number; r: number }> {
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
      const dotR = 14 * 0.56 * Math.sqrt(Math.min(1, Math.max(0.04, 1 - light)));
      if (dotR >= 0.5) {
        out.push({ x: px, y: py, r: dotR });
      }
    }
  }
  return out;
}

const ORANGE_SPHERE_DOTS = buildHalftoneSphereDots(420 * 0.5, 476 * 0.42, 420 * 0.36);
const BLUE_SPHERE_DOTS = buildHalftoneSphereDots(420 * 0.46, 476 * 0.4, 420 * 0.36);

export function HalftoneSlabSvg() {
  return (
    <svg
      viewBox="0 0 420 476"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g
        className="gb"
        fill="var(--orange)"
        transform="translate(16 10) rotate(75 210 238)"
      >
        {ORANGE_SPHERE_DOTS.map((d, i) => (
          <circle
            key={i}
            cx={d.x.toFixed(1)}
            cy={d.y.toFixed(1)}
            r={d.r.toFixed(2)}
          />
        ))}
      </g>
      <g className="gb" fill="var(--blue)" transform="rotate(15 210 238)">
        {BLUE_SPHERE_DOTS.map((d, i) => (
          <circle
            key={i}
            cx={d.x.toFixed(1)}
            cy={d.y.toFixed(1)}
            r={d.r.toFixed(2)}
          />
        ))}
      </g>
      <rect x="14" y="442" width={420 * 0.3} height="8" fill="var(--blue)" />
      <rect
        x="17"
        y="445"
        width={420 * 0.3}
        height="8"
        fill="var(--orange)"
        style={{ mixBlendMode: 'multiply' }}
      />
    </svg>
  );
}
