import React, { useEffect, useState } from "react";

// ---------------------------------------------------------------------------
//  SATIN — layered green waves with a sheen, like a satin sheet.
//  Used full-screen behind the sign-in / PIN screens and as the header band.
// ---------------------------------------------------------------------------

const W = 1440; // one period of the pattern; drawn twice so it can drift
const H = 400;

function wavePath(y, amp, phase, seg) {
  let d = `M-200 ${y}`;
  let x = -200;
  let k = phase;
  while (x < W * 2 + 200) {
    const up = (k % 2 === 0 ? -1 : 1) * amp;
    d += ` C ${x + seg * 0.38} ${y + up}, ${x + seg * 0.62} ${y + up}, ${x + seg} ${y}`;
    x += seg;
    k++;
  }
  return d + ` L ${W * 2 + 200} ${H + 200} L -200 ${H + 200} Z`;
}

// Long, shallow folds stacked close together read as draped satin.
const LAYERS = [
  { y: -10, amp: 34, phase: 0, seg: 720, grad: "satinA", dur: 60 },
  { y: 40, amp: 42, phase: 1, seg: 640, grad: "satinB", dur: 48 },
  { y: 95, amp: 30, phase: 0, seg: 760, grad: "satinC", dur: 70 },
  { y: 150, amp: 46, phase: 1, seg: 680, grad: "satinA", dur: 54 },
  { y: 205, amp: 34, phase: 0, seg: 720, grad: "satinB", dur: 64 },
  { y: 262, amp: 40, phase: 1, seg: 660, grad: "satinC", dur: 50 },
  { y: 318, amp: 30, phase: 0, seg: 740, grad: "satinA", dur: 72 },
  { y: 372, amp: 36, phase: 1, seg: 700, grad: "satinB", dur: 58 },
];

function Fold({ id, hi, op }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#2b7558" />
      <stop offset="0.06" stopColor={hi} stopOpacity={op} />
      <stop offset="0.16" stopColor="#1c5a44" />
      <stop offset="0.5" stopColor="#0f3a2b" />
      <stop offset="1" stopColor="#08241a" />
    </linearGradient>
  );
}

let satinId = 0;

export function Satin({ animated = false, className = "" }) {
  const [p] = useState(() => `s${++satinId}`);
  return (
    <svg className={"satin " + (animated ? "satin-animated " : "") + className}
      viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}base`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a2a1f" />
          <stop offset="1" stopColor="#123f2f" />
        </linearGradient>
        <Fold id={`${p}A`} hi="#a7dcc0" op="0.55" />
        <Fold id={`${p}B`} hi="#7fc3a2" op="0.45" />
        <Fold id={`${p}C`} hi="#c4ead5" op="0.4" />
        <linearGradient id={`${p}sheen`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${p}soft`} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${p}base)`} />
      <g transform={`rotate(-8 ${W / 2} ${H / 2}) scale(1.15)`} style={{ transformOrigin: "center" }} filter={`url(#${p}soft)`}>
        {LAYERS.map((l, i) => (
          <g key={i} className="satin-layer" style={{ animationDuration: `${l.dur}s`, animationDirection: i % 2 ? "reverse" : "normal" }}>
            {/* billow: the one-time "shaking out the blanket" ripple on page load */}
            <g className="satin-billow" style={{ "--i": i }}>
              <path d={wavePath(l.y, l.amp, l.phase, l.seg)} fill={`url(#${p}${l.grad.slice(-1)})`} />
            </g>
          </g>
        ))}
      </g>
      <rect width={W} height={H} fill={`url(#${p}sheen)`} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
//  WORDMARK — "goodsex" writes itself in ink, then bleeds in and settles.
// ---------------------------------------------------------------------------

let fontReady = null;
function whenFontReady() {
  if (!fontReady) {
    fontReady = document.fonts?.load
      ? Promise.race([document.fonts.load('64px "Pinyon Script"'), new Promise((r) => setTimeout(r, 1500))])
      : Promise.resolve();
  }
  return fontReady;
}

let wmId = 0;

// delayMs: wait this long before writing (used by the page-load intro).
export function InkWordmark({ size = "sm", onClick, delayMs = 0 }) {
  const [ready, setReady] = useState(false);
  const [id] = useState(() => `ink${++wmId}`);
  useEffect(() => {
    let live = true;
    whenFontReady().then(() => live && setReady(true));
    return () => { live = false; };
  }, []);

  return (
    <div className={`ink-wordmark ink-${size}` + (onClick ? " clickable" : "")} onClick={onClick}
      role={onClick ? "link" : undefined} aria-label="goodsex" style={{ "--ink-delay": `${delayMs}ms` }}>
      <svg viewBox="0 0 300 92" aria-hidden="true">
        <defs>
          <filter id={id} x="-10%" y="-30%" width="120%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="0">
              {ready && <animate attributeName="scale" from="9" to="0.6" dur="2.6s" begin={`${Math.max(0, delayMs) / 1000}s`} fill="freeze" />}
            </feDisplacementMap>
          </filter>
        </defs>
        <g filter={`url(#${id})`}>
          <text x="150" y="64" textAnchor="middle" className={"ink-text" + (ready ? " go" : "")}>
            good<tspan className="ink-bold">sex</tspan>
          </text>
        </g>
        {ready && (
          <g className="ink-blots">
            <circle cx="40" cy="70" r="2.2" />
            <circle cx="262" cy="40" r="1.6" />
            <circle cx="150" cy="80" r="1.3" />
          </g>
        )}
      </svg>
    </div>
  );
}
