import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, interpolate, useVideoConfig} from 'remotion';
import {S, SF, shadow, shadowNight, nightBg} from './site';
import {useT, ramp, gbp, T, Face, HookPicture, HookText, Cap, Glow} from './V2';
import {at} from './words';

// ---------- timing (seconds, cut timeline) ----------
const PUT = 17.66;
export const SC = {auditIn: T.returns - 0.12, calIn: PUT - 0.1, ctaIn: 20.22};
const ROWS = [
  {s: T.returns, roll: T.returns + 0.12, n: '01', label: 'Returns', sub: 'arrive 2–4 weeks later', amt: 2500, chip: 'late Dec', chipT: at('two')},
  {s: at('The', 1), roll: at('The', 1) + 0.12, n: '02', label: 'Ad spend (card)', sub: 'hits next month’s statement', amt: 4700, chip: 'Jan statement', chipT: at('hit')},
  {s: T.vat, roll: T.sixth - 0.18, n: '03', label: 'VAT', sub: '1/6 of every UK sale', amt: 3067, chip: 'due 7 Feb', chipT: at('next', 2)},
  {s: at('January') - 0.1, roll: at('restock') + 0.08, n: '04', label: 'January restock', sub: 'paid in December', amt: 6000, chip: 'paid Dec', chipT: at('December') - 0.1},
];
const BREACH = ROWS[3].roll + 0.85;
const BUFFER = 5000;
const cashAt = (t: number) => {
  let v = interpolate(t, [0.1, 1.1], [0, 18400], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  for (const r of ROWS) v -= r.amt * ramp(t, r.roll, 0.85);
  return v;
};
// face punch-ins: alternate on jump cuts, snap on the payoff
const ZOOMS: [number, number][] = [[0, 1], [1.53, 1.08], [5.15, 1], [6.06, 1.08], [8.81, 1], [9.52, 1.12], [11.68, 1.04], [11.99, 1.15], [12.82, 1], [14.97, 1.08], [17.65, 1]];
const zoomAt = (t: number) => { let z = 1; for (const [s, v] of ZOOMS) if (t >= s - 0.01) z = v; return z; };

// ---------- variant context ----------
const VCtx = React.createContext<'audit' | 'simple'>('audit');
const useV = () => React.useContext(VCtx);

// ---------- panels ----------
const PANEL_H = 1020;
const Panel: React.FC<{children: React.ReactNode; bg: string; s: number; e: number}> = ({children, bg, s, e}) => {
  const {t} = useT();
  const simple = useV() === 'simple';
  if (t < s - 0.01 || t > e + 0.4) return null;
  const inP = s <= 0.01 ? 1 : ramp(t, s, 0.6);
  if (simple) return <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 900, background: bg, opacity: s <= 0.01 ? 1 : ramp(t, s, 0.35), WebkitMaskImage: 'linear-gradient(#000 92%, transparent)'}}>{children}</div>;
  return <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: PANEL_H, background: bg, clipPath: `inset(0 0 ${(1 - inP) * 100}% 0 round 0 0 ${inP < 1 ? 40 : 0}px ${inP < 1 ? 40 : 0}px)`, WebkitMaskImage: 'linear-gradient(#000 94%, transparent)'}}>{children}</div>;
};

// ---------- scene 2: audit sheet ----------
const AuditSheet: React.FC = () => {
  const {t} = useT();
  const v = cashAt(t); const below = v < BUFFER - 1;
  const p = ramp(t, SC.auditIn + 0.15, 0.7);
  const slam = ramp(t, BREACH, 0.35);
  return <div style={{position: 'absolute', top: 222, left: 60, width: 960, background: '#fff', borderRadius: 26, boxShadow: shadow, padding: '24px 36px 18px', opacity: p,
    transform: `translateY(${(1 - p) * 60}px) scale(${1 + 0.012 * ramp(t, SC.auditIn, 15)})`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.ink3}}>
      <span style={{color: S.teal}}><span style={{display: 'inline-block', width: 24, height: 24, borderRadius: 6, background: S.teal, marginRight: 10, verticalAlign: -4}} />Monday Numbers</span><span>Cash Leak Audit · sample store</span></div>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0 8px'}}>
      <div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.ink3}}>Cash in the bank after Black Friday</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 100, letterSpacing: -3, lineHeight: 1, color: below ? S.danger : S.ink, fontVariantNumeric: 'tabular-nums'}}>{gbp(v)}</div></div>
      {slam > 0 ? <div style={{opacity: Math.min(1, slam * 3), transform: `scale(${1.12 - 0.12 * slam})`, background: S.danger, color: '#fff', borderRadius: 18, padding: '16px 26px', textAlign: 'center', boxShadow: shadowNight}}>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 48, lineHeight: 1}}>Below</div><div style={{fontFamily: SF.ui, fontWeight: 700, fontSize: 30}}>your £5,000 buffer</div></div>
        : <div style={{textAlign: 'right', fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.ink3}}>Buffer<br /><span style={{fontFamily: SF.display, fontSize: 40, color: S.ink}}>£5,000</span></div>}
    </div>
    {ROWS.map((r, i) => {
      const q = ramp(t, r.s - 0.06, 0.6);
      const hl = interpolate(ramp(t, r.s, 1.8), [0, 0.15, 1], [0, 1, 0.2]);
      const c = ramp(t, r.chipT, 0.45);
      return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 14px', borderTop: `2px solid ${S.mist}`, borderRadius: 12, background: `rgba(229,154,67,${0.22 * hl})`, opacity: 0.16 + 0.84 * q, transform: `translateX(${(1 - q) * 30}px)`}}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 16}}>
          <span style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.amber}}>{r.n}</span>
          <div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 46, color: S.ink, lineHeight: 1.05}}>{r.label}</div>
            <div style={{fontFamily: SF.body, fontSize: 28, color: S.ink3}}>{r.sub}</div></div></div>
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <span style={{opacity: c, transform: `translateY(${(1 - c) * 10}px) scale(${0.9 + 0.1 * c})`, fontFamily: SF.ui, fontWeight: 600, fontSize: 28, color: S.teal, background: S.teal50, borderRadius: 22, padding: '6px 16px'}}>{r.chip}</span>
          <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 48, color: S.danger, fontVariantNumeric: 'tabular-nums'}}>−£{r.amt.toLocaleString('en-GB')}</div></div>
      </div>;
    })}
    <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 21, color: S.ink3, marginTop: 6}}>Example numbers · sample, fictional store · reporting and analysis, not advice</div>
  </div>;
};

// ---------- scene 3: cash calendar ----------
const MONTHS = [
  {m: 'December', items: [{t: 0.14, label: 'Restock', amt: '−£6,000', when: 'mid-Dec'}, {t: 0.34, label: 'Returns', amt: '−£2,500', when: 'late Dec'}]},
  {m: 'January', items: [{t: 0.54, label: 'Ad spend', amt: '−£4,700', when: 'card, 12 Jan'}]},
  {m: 'February', items: [{t: 0.74, label: 'VAT', amt: '−£3,067', when: '7 Feb'}]},
];
const CAL_LOW = 0.92;
const Calendar: React.FC = () => {
  const {t, fps} = useT();
  const s0 = SC.calIn;
  const title = ramp(t, s0, 0.5);
  const low = ramp(t, s0 + CAL_LOW, 0.45);
  return <div style={{position: 'absolute', top: 226, left: 50, width: 980}}>
    <div style={{opacity: title, transform: `translateY(${(1 - title) * 20}px)`, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
      <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 64, color: S.linen, letterSpacing: -2}}>Your cash calendar</div>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.onNight2}}>Example numbers</div></div>
    <div style={{display: 'flex', gap: 16, marginTop: 20}}>
      {MONTHS.map((mo, i) => { const c = ramp(t, s0 + 0.05 + i * 0.06, 0.5);
        return <div key={i} style={{flex: 1, height: 410, background: 'rgba(246,243,238,0.08)', border: '2px solid rgba(246,243,238,0.18)', borderRadius: 22, padding: 16, opacity: c, transform: `translateY(${(1 - c) * 30}px)`}}>
          <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 36, color: S.onNight2, marginBottom: 14}}>{mo.m}</div>
          {mo.items.map((it, j) => { const q = ramp(t, s0 + it.t, 0.45); return <div key={j} style={{opacity: q, transform: `translateY(${(1 - q) * -40}px)`, background: '#fff', borderRadius: 16, padding: '12px 14px', marginBottom: 12, boxShadow: shadowNight}}>
            <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.ink3}}>{it.when}</div>
            <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 44, color: S.ink, lineHeight: 1.05}}>{it.label}</div>
            <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 42, color: S.danger}}>{it.amt}</div></div>; })}
        </div>; })}
    </div>
    <div style={{marginTop: 20, opacity: low, transform: `scale(${1.08 - 0.08 * low})`, background: S.amberLit, borderRadius: 22, padding: '18px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', boxShadow: shadowNight}}>
      <span style={{fontFamily: SF.ui, fontWeight: 700, fontSize: 30, color: S.ink}}>Lowest point</span>
      <span style={{fontFamily: SF.display, fontWeight: 600, fontSize: 52, color: S.ink, letterSpacing: -1}}>£2,133 · w/c 9 Feb</span></div>
  </div>;
};


// ================= SIMPLE VARIANT: one number, one bar, one wave at a time =================
const ICONS: Record<string, string> = {
  '01': 'M24 52 L60 34 L96 52 L96 92 L60 110 L24 92 Z M24 52 L60 70 L96 52 M60 70 L60 110 M86 18 C74 6 52 8 44 22 M44 22 L42 8 M44 22 L58 20',
  '02': 'M14 34 H106 A8 8 0 0 1 114 42 V90 A8 8 0 0 1 106 98 H14 A8 8 0 0 1 6 90 V42 A8 8 0 0 1 14 34 Z M6 52 H114 M22 80 H52',
  '03': 'M32 96 L88 24 M38 30 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M82 90 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0',
  '04': 'M14 70 H54 V110 H14 Z M66 70 H106 V110 H66 Z M40 30 H80 V70 H40 Z',
};
const Icon: React.FC<{d: string; p: number; color: string}> = ({d, p, color}) => (
  <svg width={150} height={150} viewBox="0 0 120 120"><path d={d} fill="none" stroke={color} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} /></svg>
);
const SimpleWaves: React.FC = () => {
  const {t} = useT();
  const v = cashAt(t); const below = v < BUFFER - 1;
  const p = ramp(t, SC.auditIn + 0.15, 0.6);
  const W = 900; const frac = Math.max(0, v / 18400); const bufX = (BUFFER / 18400) * W;
  const cur = [...ROWS].reverse().find((r) => t >= r.s - 0.05);
  const idx = cur ? ROWS.indexOf(cur) : -1;
  const breach = ramp(t, BREACH, 0.5);
  return <div style={{position: 'absolute', top: 226, left: 90, width: W, opacity: p}}>
    <div style={{textAlign: 'center', fontFamily: SF.ui, fontWeight: 600, fontSize: 30, color: S.ink3}}>Cash in the bank · example</div>
    <div style={{textAlign: 'center', fontFamily: SF.display, fontWeight: 600, fontSize: 100, letterSpacing: -3, lineHeight: 1.05, color: below ? S.danger : S.ink, fontVariantNumeric: 'tabular-nums'}}>{gbp(v)}</div>
    <div style={{position: 'relative', marginTop: 26, height: 44, borderRadius: 22, background: S.mist, overflow: 'visible'}}>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${frac * 100}%`, borderRadius: 22, background: below ? S.danger : S.teal}} />
      <div style={{position: 'absolute', left: bufX, top: -12, bottom: -12, width: 4, borderRadius: 2, background: S.amber}} />
      <div style={{position: 'absolute', left: bufX - 120, top: 62, width: 240, textAlign: 'center', fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.amber}}>£5,000 buffer</div>
    </div>
    <div style={{position: 'relative', height: 260, marginTop: 84}}>
      {ROWS.map((r, i) => {
        const inP = ramp(t, r.s - 0.05, 0.55);
        const outP = i < ROWS.length - 1 ? ramp(t, ROWS[i + 1].s - 0.2, 0.35) : breach;
        if (inP <= 0 || outP >= 1) return null;
        return <div key={i} style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 34, opacity: inP * (1 - outP), transform: `translateY(${(1 - inP) * 16}px)`}}>
          <div style={{width: 170, height: 170, borderRadius: 36, background: '#fff', border: `2px solid ${S.mist}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Icon d={ICONS[r.n]} p={ramp(t, r.s, 0.8)} color={S.teal} /></div>
          <div>
            <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 76, color: S.ink, letterSpacing: -2, lineHeight: 1}}>{r.label.replace(' (card)', '')}</div>
            <div style={{fontFamily: SF.body, fontSize: 34, color: S.ink3, marginTop: 8}}>{r.sub}</div>
            <div style={{display: 'inline-block', marginTop: 14, fontFamily: SF.display, fontWeight: 600, fontSize: 48, color: S.danger, fontVariantNumeric: 'tabular-nums'}}>−£{r.amt.toLocaleString('en-GB')}</div>
          </div>
        </div>;
      })}
      {breach > 0 && <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', opacity: breach}}>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 76, color: S.danger, letterSpacing: -2, lineHeight: 1}}>Below your buffer</div>
        <div style={{fontFamily: SF.body, fontSize: 34, color: S.ink3, marginTop: 14}}>£2,133 left · buffer £5,000</div>
      </div>}
    </div>
  </div>;
};

const TL = [{x: 0.16, label: 'Restock', amt: '−£6,000', when: 'mid-Dec', at: 0.14}, {x: 0.3, label: 'Returns', amt: '−£2,500', when: 'late Dec', at: 0.32},
  {x: 0.5, label: 'Ad spend', amt: '−£4,700', when: '12 Jan', at: 0.5}, {x: 0.79, label: 'VAT', amt: '−£3,067', when: '7 Feb', at: 0.68}];
const Timeline: React.FC = () => {
  const {t} = useT();
  const s0 = SC.calIn; const W = 900;
  const title = ramp(t, s0, 0.5); const line = ramp(t, s0 + 0.05, 0.6); const low = ramp(t, s0 + CAL_LOW, 0.45);
  return <div style={{position: 'absolute', top: 226, left: 90, width: W}}>
    <div style={{opacity: title, fontFamily: SF.display, fontWeight: 500, fontSize: 72, color: S.linen, letterSpacing: -2, lineHeight: 1}}>Your cash calendar</div>
    <div style={{opacity: title, fontFamily: SF.ui, fontWeight: 600, fontSize: 30, color: S.onNight2, marginTop: 10}}>Example numbers · Dec → Feb</div>
    <div style={{position: 'relative', height: 360, marginTop: 30}}>
      <div style={{position: 'absolute', top: 180, left: 0, width: W * line, height: 4, borderRadius: 2, background: 'rgba(246,243,238,0.6)'}} />
      {['Dec', 'Jan', 'Feb'].map((m, i) => <div key={m} style={{position: 'absolute', top: 196, left: [0, 0.4, 0.66][i] * W, opacity: line, fontFamily: SF.ui, fontWeight: 600, fontSize: 28, color: S.onNight2}}>{m}</div>)}
      {TL.map((d, i) => { const q = ramp(t, s0 + d.at, 0.45); const up = i % 2 === 0;
        return <div key={i} style={{position: 'absolute', left: Math.min(W - 260, Math.max(0, d.x * W - 130)), top: up ? 20 : 250, width: 260, whiteSpace: 'nowrap', textAlign: 'center', opacity: q, transform: `translateY(${(1 - q) * (up ? -10 : 10)}px)`}}>
          {!up && <div style={{height: 0}} />}
          <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.onNight2}}>{d.when}</div>
          <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 44, color: S.linen, lineHeight: 1.05}}>{d.label}</div>
          <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 38, color: S.amberLit}}>{d.amt}</div>
        </div>; })}
      {TL.map((d, i) => { const q = ramp(t, s0 + d.at, 0.35); return <div key={'d' + i} style={{position: 'absolute', top: 170, left: d.x * W - 12, width: 24, height: 24, borderRadius: 12, background: S.linen, opacity: q}} />; })}
    </div>
    <div style={{marginTop: 30, opacity: low, background: S.amberLit, borderRadius: 22, padding: '18px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
      <span style={{fontFamily: SF.ui, fontWeight: 700, fontSize: 30, color: S.ink}}>Lowest point</span>
      <span style={{fontFamily: SF.display, fontWeight: 600, fontSize: 52, color: S.ink, letterSpacing: -1}}>£2,133 · w/c 9 Feb</span></div>
  </div>;
};

// ---------- scene 4: full-screen CTA ----------
const CTA: React.FC = () => {
  const {t} = useT();
  const s0 = SC.ctaIn;
  const typed = 'SHEET'.slice(0, Math.max(0, Math.min(5, Math.floor((t - (s0 + 0.35)) / 0.09))));
  const h1 = ramp(t, s0 + 0.05, 0.6); const box = ramp(t, s0 + 0.2, 0.6); const card = ramp(t, s0 + 0.9, 0.7); const sign = ramp(t, 22.3, 0.7);
  return <AbsoluteFill style={{padding: '220px 70px 0', justifyContent: 'center'}}>
    <div style={{opacity: h1, transform: `translateY(${(1 - h1) * 24}px)`}}>
      <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 120, letterSpacing: -4, lineHeight: 1, color: S.linen}}>Comment<br /><span style={{color: S.amberLit}}>SHEET</span></div>
      <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 50, letterSpacing: -1.2, lineHeight: 1.15, color: S.onNight2, marginTop: 20}}>I’ll send you the free cash sheet</div></div>
    <div style={{marginTop: 54, opacity: box, transform: `translateY(${(1 - box) * 24}px)`, background: '#fff', borderRadius: 48, padding: '28px 36px', display: 'flex', alignItems: 'center', gap: 24, boxShadow: shadowNight}}>
      <div style={{width: 70, height: 70, borderRadius: 35, background: S.teal50, flexShrink: 0}} />
      <div style={{flex: 1, fontFamily: SF.ui, fontWeight: 600, fontSize: 54, color: typed ? S.ink : S.ink3}}>{typed || 'Add a comment…'}<span style={{opacity: Math.floor(t * 3) % 2 ? 1 : 0, color: S.teal}}>|</span></div>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 40, color: typed.length === 5 ? S.teal : S.line2}}>Post</div>
    </div>
    <div style={{marginTop: 44, opacity: card, transform: `translateY(${(1 - card) * 50}px) rotate(${-1.2 * card}deg)`, background: '#fff', borderRadius: 30, boxShadow: shadowNight, padding: 36, display: 'flex', gap: 34, alignItems: 'center'}}>
      <div style={{width: 320, height: 224, borderRadius: 14, border: `2px solid ${S.mist}`, background: `repeating-linear-gradient(0deg, ${S.mist} 0 2px, transparent 2px 37px), repeating-linear-gradient(90deg, ${S.mist} 0 2px, transparent 2px 80px)`, position: 'relative', flexShrink: 0}}>
        <svg width={320} height={224} style={{position: 'absolute'}}><path d="M12,48 C74,48 74,98 128,104 C180,110 192,160 230,162 C268,164 282,172 308,172" stroke={S.teal} strokeWidth={6} fill="none" /><circle cx={230} cy={162} r={12} fill={S.amberLit} stroke="#fff" strokeWidth={4} /></svg></div>
      <div><div style={{fontFamily: SF.ui, fontWeight: 700, fontSize: 28, color: S.amber}}>FREE · Excel</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 64, color: S.ink, lineHeight: 1.02, letterSpacing: -1.5}}>The cash sheet</div>
        <div style={{fontFamily: SF.body, fontSize: 30, color: S.ink3, marginTop: 6}}>Your 13 weeks, mapped</div></div>
    </div>
    <div style={{marginTop: 64, opacity: sign, display: 'flex', alignItems: 'center', gap: 24}}>
      <div style={{width: 84, height: 84, borderRadius: 20, background: S.linen, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SF.display, fontWeight: 600, fontSize: 46, color: S.teal}}>M</div>
      <div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 52, color: S.linen, letterSpacing: -1}}>Monday Numbers</div>
        <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 44, color: S.onNight2}}>Your real cash, every Monday.</div></div>
    </div>
  </AbsoluteFill>;
};

// ---------- sound design (Mixkit full-quality WAV) ----------
type Cue = [number, string, number, number?]; // time, file, volume, max seconds
const tickRoll = (s: number): Cue[] => { const out: Cue[] = []; let x = s; for (let k = 0; k < 7; k++) { out.push([x, 'click', 0.13 - k * 0.012, 0.2]); x += 0.035 + k * 0.015; } return out; };
export const CUES: Cue[] = [
  [0.0, 'subhit', 0.55], [0.05, 'pop', 0.22],
  [SC.auditIn - 0.1, 'whoosh', 0.3],
  ...ROWS.flatMap((r) => tickRoll(r.roll)),
  [T.never - 0.01, 'subhit', 0.4],
  [BREACH - 1.49, 'riser', 0.2], [BREACH - 0.01, 'subhit', 0.62], [BREACH - 0.01, 'deepimpact', 0.42],
  [SC.calIn - 0.1, 'sweep', 0.28], [SC.calIn + CAL_LOW, 'click', 0.24, 0.2],
  [SC.ctaIn - 0.05, 'whoosh', 0.26], [SC.ctaIn + 0.35, 'typing', 0.24, 0.5], [SC.ctaIn + 0.9, 'pop', 0.22],
];
const Sfx: React.FC<{simple?: boolean}> = ({simple}) => {
  const {fps} = useVideoConfig();
  const cues = simple ? CUES.filter((c) => !(c[1] === 'click' && (c[3] ?? 1) <= 0.2 && c[2] < 0.15)) : CUES;
  return <>{cues.map(([s, f, v, max], i) => { const d = max ?? 2.6; const n = Math.round(d * fps);
    return <Sequence key={i} from={Math.max(0, Math.round(s * fps))} durationInFrames={n}>
      <Audio src={staticFile(`sfx/${f}.wav`)} volume={(fr) => v * interpolate(fr, [n - 2, n], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /></Sequence>; })}</>;
};

export const FINAL_FRAMES = Math.round(24.3 * 30);
export const Final: React.FC<{variant?: 'audit' | 'simple'}> = ({variant = 'audit'}) => {
  const {t} = useT();
  const simple = variant === 'simple';
  const paper = t >= SC.auditIn && t < SC.calIn;
  const hookOut = 1 - ramp(t, SC.auditIn + 0.12, 0.3);
  return <VCtx.Provider value={variant}><AbsoluteFill style={{background: S.night3}}>
    {simple ? <AbsoluteFill style={{top: 860, overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: -420, filter: 'blur(36px) brightness(0.95)', transform: 'scale(1.15)'}}><Face /></div>
      <div style={{position: 'absolute', left: (1080 - 1080 * 0.84) / 2, top: -332, WebkitMaskImage: 'linear-gradient(90deg, transparent 0, #000 60px, #000 calc(100% - 60px), transparent 100%)'}}><Face scale={0.84} /></div>
    </AbsoluteFill>
    : <AbsoluteFill style={{top: 820, overflow: 'hidden'}}><div style={{position: 'absolute', top: -480, transform: `scale(${zoomAt(t)})`, transformOrigin: '540px 1000px'}}><Face /></div></AbsoluteFill>}
    <Panel bg={nightBg} s={0} e={SC.auditIn + 0.6}>
      <div style={{position: 'absolute', top: 250, left: 60, width: 980, opacity: hookOut}}><HookText size={88} /><div style={{marginTop: 34}}><HookPicture w={560} /></div></div>
    </Panel>
    <Panel bg={S.paper} s={SC.auditIn} e={SC.calIn + 0.6}>{variant === 'simple' ? <SimpleWaves /> : <AuditSheet />}</Panel>
    <Panel bg={nightBg} s={SC.calIn} e={SC.ctaIn + 0.3}>{variant === 'simple' ? <Timeline /> : <Calendar />}</Panel>
    {t < SC.ctaIn + 0.2 && <Cap y={1095} style="light" />}
    {!simple && <Glow s={T.never} />}
    {!simple && <Glow s={BREACH} color="190,60,40" />}
    {t >= SC.ctaIn && <AbsoluteFill style={{background: nightBg, opacity: ramp(t, SC.ctaIn, 0.18)}}><CTA /></AbsoluteFill>}
    <Sfx simple={simple} />
  </AbsoluteFill></VCtx.Provider>;
};
