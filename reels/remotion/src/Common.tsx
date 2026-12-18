import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, F} from './brand';
import {CHUNKS, KEY, clean, at} from './words';

export const useT = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); return {f, fps, t: f / fps}; };
const ease = Easing.bezier(0.22, 1, 0.36, 1);

export const Grid: React.FC = () => (
  <AbsoluteFill style={{background: C.paper,
    backgroundImage: `linear-gradient(${C.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${C.grid} 1.5px, transparent 1.5px)`,
    backgroundSize: '40px 40px', backgroundPosition: '-1px -1px'}} />
);

// money timeline (example numbers)
const STEPS: [number, number, number][] = [ // [startSec, durSec, value]
  [0.25, 1.1, 18400], [2.6, 1.0, 15900], [5.35, 1.0, 11200], [9.5, 1.0, 8133]];
export const cash = (t: number) => {
  let v = 0, prev = 0;
  for (const [s, d, val] of STEPS) {
    if (t >= s) { v = interpolate(t, [s, s + d], [prev, val], {extrapolateRight: 'clamp', easing: ease}); }
    prev = val; if (t < s) break;
  }
  return v;
};
export const fmt = (v: number) => '£' + Math.round(v).toLocaleString('en-GB');

export const Counter: React.FC<{size?: number; color?: string; label?: boolean}> = ({size = 150, color = C.ink, label = true}) => {
  const {t} = useT();
  const v = cash(t);
  const red = t > 9.6;
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {label && <div style={{fontFamily: F.body, fontWeight: 700, fontSize: size * 0.2, letterSpacing: 3, color: C.teal, textTransform: 'uppercase'}}>Cash in the bank</div>}
      <div style={{fontFamily: F.mono, fontWeight: 700, fontSize: size, color: red ? C.red : color, fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>{fmt(v)}</div>
    </div>
  );
};

export const ExampleChip: React.FC<{dark?: boolean}> = ({dark}) => (
  <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 26, padding: '8px 18px', borderRadius: 40,
    background: dark ? 'rgba(255,255,255,0.14)' : 'rgba(31,42,48,0.08)', color: dark ? '#fff' : C.ink}}>Example numbers</div>
);

// calendar with weights dropping in
const WAVES = [
  {word: 'Returns', label: 'Returns', sub: '2–4 weeks later', col: 2.3, val: '−£2,500', n: 1},
  {word: 'card', label: 'Ad card', sub: 'next statement', col: 5.9, val: '−£4,700', n: 1},
  {word: 'sixth', label: 'VAT', sub: '1/6 of every sale', col: 9.6, val: '−£3,067', n: 1},
];
export const Calendar: React.FC<{w: number; dark?: boolean}> = ({w, dark}) => {
  const {t, fps} = useT();
  const cols = 12; const cw = w / cols;
  const months = ['DEC', 'JAN', 'FEB'];
  const fg = dark ? '#fff' : C.ink; const line = dark ? 'rgba(255,255,255,0.25)' : C.grid;
  return (
    <div style={{width: w, position: 'relative', height: 300}}>
      <div style={{display: 'flex', position: 'absolute', top: 210, left: 0, width: w}}>
        {months.map((m) => <div key={m} style={{width: cw * 4, borderLeft: `2px solid ${line}`, fontFamily: F.mono, fontWeight: 700, fontSize: 26, color: fg, opacity: 0.7, paddingLeft: 10}}>{m}</div>)}
      </div>
      <div style={{position: 'absolute', top: 196, left: 0, width: w, height: 4, background: dark ? 'rgba(255,255,255,0.5)' : C.ink, opacity: 0.8}} />
      {WAVES.map((wv, i) => {
        const s = at(wv.word, wv.n) - 0.15;
        const p = spring({frame: Math.round((t - s) * fps), fps, config: {damping: 13, stiffness: 140}});
        if (t < s) return null;
        const y = interpolate(p, [0, 1], [-160, 0]);
        return (
          <div key={i} style={{position: 'absolute', left: wv.col * cw - 95, top: 40 + y, width: 190, opacity: Math.min(1, p * 2),
            display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <div style={{background: i === 2 ? C.red : C.orange, color: '#fff', fontFamily: F.head, fontWeight: 800, fontSize: 34, padding: '14px 18px', borderRadius: 14, width: '100%', textAlign: 'center', boxShadow: '0 10px 24px rgba(0,0,0,0.18)'}}>
              {wv.label}<div style={{fontFamily: F.mono, fontSize: 26, fontWeight: 700, opacity: 0.95}}>{wv.val}</div>
            </div>
            <div style={{width: 4, height: 30, alignSelf: 'center', background: i === 2 ? C.red : C.orange}} />
          </div>
        );
      })}
    </div>
  );
};

export const Glow: React.FC<{atSec: number}> = ({atSec}) => {
  const {t} = useT();
  const o = interpolate(t, [atSec - 0.05, atSec + 0.1, atSec + 0.55], [0, 0.75, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{pointerEvents: 'none', opacity: o, background: `radial-gradient(circle at 50% 45%, rgba(200,113,26,0.85) 0%, rgba(200,113,26,0.35) 35%, rgba(200,113,26,0) 70%)`, mixBlendMode: 'screen'}} />;
};

// caption styles
export const Caption: React.FC<{y: number; mode: 'pill' | 'robert' | 'bold'}> = ({y, mode}) => {
  const {t, fps} = useT();
  const c = CHUNKS.find((k) => t >= k.s && t < k.e);
  if (!c) return null;
  const p = spring({frame: Math.round((t - c.s) * fps), fps, config: {damping: 14, stiffness: 220}});
  const sc = interpolate(p, [0, 1], [0.82, 1]);
  return (
    <div style={{position: 'absolute', top: y, left: 0, width: '100%', display: 'flex', justifyContent: 'center', transform: `scale(${sc})`}}>
      <div style={{display: 'flex', gap: 14, alignItems: 'center', ...(mode === 'pill' ? {background: '#fff', padding: '14px 26px', borderRadius: 18, boxShadow: '0 8px 24px rgba(0,0,0,0.15)'} : {})}}>
        {c.words.map((w, i) => {
          const k = KEY.has(clean(w.t).toLowerCase());
          const active = t >= w.s;
          const txt = clean(w.t);
          if (mode === 'robert') return <span key={i} style={{fontFamily: F.body, fontWeight: 700, fontSize: 64, color: '#fff', textShadow: '0 3px 14px rgba(0,0,0,0.6)', opacity: active ? 1 : 0.0}}>{txt.toLowerCase()}</span>;
          if (mode === 'bold') return <span key={i} style={{fontFamily: F.head, fontWeight: 800, fontSize: 84, color: k ? C.orange : '#fff', textShadow: '0 4px 18px rgba(0,0,0,0.55)', opacity: active ? 1 : 0.35, letterSpacing: -1}}>{txt}</span>;
          return <span key={i} style={{fontFamily: F.body, fontWeight: 800, fontSize: 58, color: k ? '#fff' : (active ? C.ink : '#9AA3A8'), background: k ? C.orange : 'transparent', padding: k ? '2px 14px' : 0, borderRadius: 10}}>{txt}</span>;
        })}
      </div>
    </div>
  );
};

// punch-in: alternate zoom per sentence
export const usePunch = () => {
  const {t} = useT();
  const marks = [0, at('Returns'), at('card'), at('VAT', 1), at('never'), at('restock')];
  let idx = 0; marks.forEach((m, i) => { if (t >= m - 0.02) idx = i; });
  return idx % 2 === 1 ? 1.12 : 1.0;
};
