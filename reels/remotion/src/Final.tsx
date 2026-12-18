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

// ---------- panels ----------
const PANEL_H = 1020;
const Panel: React.FC<{children: React.ReactNode; bg: string; s: number; e: number}> = ({children, bg, s, e}) => {
  const {t} = useT();
  if (t < s - 0.01 || t > e + 0.4) return null;
  const inP = s <= 0.01 ? 1 : ramp(t, s, 0.6);
  return <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: PANEL_H, background: bg, clipPath: `inset(0 0 ${(1 - inP) * 100}% 0 round 0 0 ${inP < 1 ? 40 : 0}px ${inP < 1 ? 40 : 0}px)`, WebkitMaskImage: 'linear-gradient(#000 94%, transparent)'}}>{children}</div>;
};

// ---------- scene 2: audit sheet ----------
const AuditSheet: React.FC = () => {
  const {t} = useT();
  const v = cashAt(t); const below = v < BUFFER - 1;
  const p = ramp(t, SC.auditIn + 0.15, 0.7);
  const slam = ramp(t, BREACH, 0.35);
  return <div style={{position: 'absolute', top: 222, left: 40, width: 1000, background: '#fff', borderRadius: 26, boxShadow: shadow, padding: '24px 36px 18px', opacity: p,
    transform: `translateY(${(1 - p) * 60}px) scale(${1 + 0.012 * ramp(t, SC.auditIn, 15)})`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.ink3}}>
      <span style={{color: S.teal}}><span style={{display: 'inline-block', width: 24, height: 24, borderRadius: 6, background: S.teal, marginRight: 10, verticalAlign: -4}} />Monday Numbers</span><span>Cash Leak Audit · sample store</span></div>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0 8px'}}>
      <div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.ink3}}>Cash in the bank after Black Friday</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 112, letterSpacing: -3, lineHeight: 1, color: below ? S.danger : S.ink, fontVariantNumeric: 'tabular-nums'}}>{gbp(v)}</div></div>
      {slam > 0 ? <div style={{opacity: Math.min(1, slam * 3), transform: `scale(${1.12 - 0.12 * slam})`, background: S.danger, color: '#fff', borderRadius: 18, padding: '14px 22px', textAlign: 'center', boxShadow: shadowNight}}>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 44, lineHeight: 1}}>Below</div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 28}}>your £5,000 buffer</div></div>
        : <div style={{textAlign: 'right', fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.ink3}}>Buffer<br /><span style={{fontFamily: SF.display, fontSize: 40, color: S.ink}}>£5,000</span></div>}
    </div>
    {ROWS.map((r, i) => {
      const q = ramp(t, r.s - 0.06, 0.6);
      const hl = interpolate(ramp(t, r.s, 1.8), [0, 0.15, 1], [0, 1, 0.2]);
      const c = ramp(t, r.chipT, 0.45);
      return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderTop: `2px solid ${S.mist}`, borderRadius: 12, background: `rgba(229,154,67,${0.22 * hl})`, opacity: 0.16 + 0.84 * q, transform: `translateX(${(1 - q) * 30}px)`}}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 16}}>
          <span style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.amber}}>{r.n}</span>
          <div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 46, color: S.ink, lineHeight: 1.05}}>{r.label}</div>
            <div style={{fontFamily: SF.body, fontSize: 28, color: S.ink3}}>{r.sub}</div></div></div>
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <span style={{opacity: c, transform: `translateY(${(1 - c) * 10}px) scale(${0.9 + 0.1 * c})`, fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.teal, background: S.teal50, borderRadius: 20, padding: '6px 14px'}}>{r.chip}</span>
          <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 48, color: S.danger, fontVariantNumeric: 'tabular-nums'}}>−£{r.amt.toLocaleString('en-GB')}</div></div>
      </div>;
    })}
    <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 21, color: S.ink3, marginTop: 6}}>Example numbers · sample, fictional store · reporting and analysis, not advice</div>
  </div>;
};

// ---------- scene 3: cash calendar ----------
const MONTHS = [
  {m: 'December', items: [{t: 0.14, label: 'Restock', amt: '−£6,000', when: 'mid-Dec'}, {t: 0.34, label: 'Returns', amt: '−£2,500', when: 'late Dec'}]},
  {m: 'January', items: [{t: 0.54, label: 'Ad card', amt: '−£4,700', when: '12 Jan'}]},
  {m: 'February', items: [{t: 0.74, label: 'VAT', amt: '−£3,067', when: '7 Feb'}]},
];
const CAL_LOW = 0.92;
const Calendar: React.FC = () => {
  const {t, fps} = useT();
  const s0 = SC.calIn;
  const title = ramp(t, s0, 0.5);
  const low = ramp(t, s0 + CAL_LOW, 0.45);
  return <div style={{position: 'absolute', top: 232, left: 50, width: 980}}>
    <div style={{opacity: title, transform: `translateY(${(1 - title) * 20}px)`, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
      <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 64, color: S.linen, letterSpacing: -2}}>Your cash calendar</div>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.onNight2}}>Example numbers</div></div>
    <div style={{display: 'flex', gap: 18, marginTop: 26}}>
      {MONTHS.map((mo, i) => { const c = ramp(t, s0 + 0.05 + i * 0.06, 0.5);
        return <div key={i} style={{flex: 1, height: 380, background: 'rgba(246,243,238,0.08)', border: '2px solid rgba(246,243,238,0.18)', borderRadius: 22, padding: 16, opacity: c, transform: `translateY(${(1 - c) * 30}px)`}}>
          <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 30, color: S.onNight2, marginBottom: 12}}>{mo.m}</div>
          {mo.items.map((it, j) => { const q = ramp(t, s0 + it.t, 0.45); return <div key={j} style={{opacity: q, transform: `translateY(${(1 - q) * -40}px)`, background: '#fff', borderRadius: 16, padding: '12px 14px', marginBottom: 12, boxShadow: shadowNight}}>
            <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 20, color: S.ink3}}>{it.when}</div>
            <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 34, color: S.ink, lineHeight: 1.05}}>{it.label}</div>
            <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 32, color: S.danger}}>{it.amt}</div></div>; })}
        </div>; })}
    </div>
    <div style={{marginTop: 24, opacity: low, transform: `scale(${1.08 - 0.08 * low})`, background: S.amberLit, borderRadius: 22, padding: '18px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', boxShadow: shadowNight}}>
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
  return <AbsoluteFill style={{padding: '0 70px', justifyContent: 'center'}}>
    <div style={{opacity: h1, transform: `translateY(${(1 - h1) * 24}px)`}}>
      <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 124, letterSpacing: -4, lineHeight: 0.98, color: S.linen}}>Comment<br /><span style={{color: S.amberLit}}>SHEET</span></div>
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
      <div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 46, color: S.linen, letterSpacing: -1}}>Monday Numbers</div>
        <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 40, color: S.onNight2}}>Your real cash, every Monday.</div></div>
    </div>
  </AbsoluteFill>;
};

// ---------- sound design (Mixkit full-quality WAV) ----------
type Cue = [number, string, number, number?]; // time, file, volume, max seconds
const tickRoll = (s: number): Cue[] => { const out: Cue[] = []; let x = s; for (let k = 0; k < 9; k++) { out.push([x, 'click', 0.14 - k * 0.008, 0.2]); x += 0.03 + k * 0.012; } return out; };
export const CUES: Cue[] = [
  [0.0, 'subhit', 0.55], [0.05, 'pop', 0.22],
  [SC.auditIn - 0.1, 'whoosh', 0.3],
  ...ROWS.map((r): Cue => [r.s - 0.04, 'click', 0.24, 0.2]),
  ...ROWS.flatMap((r) => tickRoll(r.roll)),
  [T.never - 0.01, 'subhit', 0.42],
  [BREACH - 1.49, 'riser', 0.2], [BREACH - 0.01, 'subhit', 0.62], [BREACH - 0.01, 'deepimpact', 0.42],
  [SC.calIn - 0.1, 'sweep', 0.28],
  ...MONTHS.flatMap((mo) => mo.items.map((it): Cue => [SC.calIn + it.t, 'click', 0.2, 0.2])),
  [SC.calIn + CAL_LOW, 'subhit', 0.32],
  [SC.ctaIn - 0.05, 'whoosh', 0.26], [SC.ctaIn + 0.35, 'typing', 0.24, 0.5], [SC.ctaIn + 0.9, 'pop', 0.22], [22.3, 'subhit', 0.2],
];
const Sfx: React.FC = () => {
  const {fps} = useVideoConfig();
  return <>{CUES.map(([s, f, v, max], i) => { const d = max ?? 2.6; const n = Math.round(d * fps);
    return <Sequence key={i} from={Math.max(0, Math.round(s * fps))} durationInFrames={n}>
      <Audio src={staticFile(`sfx/${f}.wav`)} volume={(fr) => v * interpolate(fr, [n - 2, n], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /></Sequence>; })}</>;
};

export const FINAL_FRAMES = Math.round(24.3 * 30);
export const Final: React.FC = () => {
  const {t} = useT();
  const paper = t >= SC.auditIn && t < SC.calIn;
  const hookOut = 1 - ramp(t, SC.auditIn - 0.3, 0.25);
  return <AbsoluteFill style={{background: S.night3}}>
    <AbsoluteFill style={{top: 820, overflow: 'hidden'}}><div style={{position: 'absolute', top: -480, transform: `scale(${zoomAt(t)})`, transformOrigin: '540px 1000px'}}><Face /></div></AbsoluteFill>
    <Panel bg={nightBg} s={0} e={SC.auditIn + 0.6}>
      <div style={{position: 'absolute', top: 250, left: 80, width: 920, opacity: hookOut}}><HookText size={98} /><div style={{marginTop: 34}}><HookPicture w={600} /></div></div>
    </Panel>
    <Panel bg={S.paper} s={SC.auditIn} e={SC.calIn + 0.6}><AuditSheet /></Panel>
    <Panel bg={nightBg} s={SC.calIn} e={SC.ctaIn + 0.3}><Calendar /></Panel>
    {t < SC.ctaIn + 0.2 && <Cap y={1000} style={paper ? 'light' : 'night'} />}
    <Glow s={T.never} />
    <Glow s={BREACH} color="190,60,40" />
    {t >= SC.ctaIn && <AbsoluteFill style={{background: nightBg, opacity: ramp(t, SC.ctaIn, 0.18)}}><CTA /></AbsoluteFill>}
    <Sfx />
  </AbsoluteFill>;
};
