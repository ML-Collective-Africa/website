import type { CSSProperties } from 'react';

/* "404" drawn as data points that drift in and settle, like a model converging.
   One pink point never joins: the missing page, an outlier. Decorative only. */

const DIGITS: Record<string, string[]> = {
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
};

// Fixed seed, so the scatter is the same on every visit and every render.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

type Dot = { x: number; y: number; tone: 'ink' | 'purple'; dx: number; dy: number; delay: number };

function dots(): Dot[] {
  const rand = seeded(404);
  const out: Dot[] = [];
  ['4', '0', '4'].forEach((d, i) => {
    DIGITS[d].forEach((row, y) =>
      [...row].forEach((bit, x) => {
        if (bit !== '1') return;
        const angle = rand() * Math.PI * 2;
        const dist = 4 + rand() * 7;
        out.push({
          x: i * 7 + x,
          y,
          tone: d === '0' ? 'purple' : 'ink',
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          delay: Math.round(rand() * 450),
        });
      }),
    );
  });
  return out;
}

const DOTS = dots();

export function OutlierArt() {
  return (
    <svg className="outlier" viewBox="-1 -3 25 10.4" aria-hidden="true" focusable="false">
      {DOTS.map((d, i) => (
        <circle
          key={i}
          className={`outlier__dot outlier__dot--${d.tone}`}
          cx={d.x}
          cy={d.y}
          r={0.36}
          style={{ '--dx': `${d.dx}px`, '--dy': `${d.dy}px`, '--d': `${d.delay}ms` } as CSSProperties}
        />
      ))}
      <g className="outlier__stray">
        <circle className="outlier__ring" cx={22.4} cy={-1.2} r={0.42} />
        <circle className="outlier__pin" cx={22.4} cy={-1.2} r={0.42} />
        <text className="outlier__label" x={22.4} y={0.75} textAnchor="middle">
          this page
        </text>
      </g>
    </svg>
  );
}
