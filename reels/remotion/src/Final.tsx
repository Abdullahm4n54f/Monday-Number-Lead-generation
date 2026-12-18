import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, interpolate, useVideoConfig} from 'remotion';
import {S, SF, shadow, shadowNight, nightBg} from './site';
import {useT, ramp, gbp, T, Face, HookPicture, HookText, Cap, Glow} from './V2';
import {at, DUR} from './words';

// ---- timing (seconds, cut timeline) ----
const RESTOCK = at('restock');
const PUT = 17.66; const COMMENT = 19.72;
export const SC = {auditIn: T.returns - 0.12, calIn: PUT - 0.1, ctaIn: COMMENT - 0.08};
const ROWS = [
  {s: T.returns, n: '01', label: 'Returns', sub: 'arrive 2–4 weeks later', amt: 2500},
  {s: T.card - 0.25, n: '02', label: 'Ad card', sub: 'next month’s statement', amt: 4700},
  {s: T.sixth, n: '03', label: 'VAT', sub: '1/6 of every UK sale', amt: 3067},
  {s: RESTOCK, n: '04', label: 'January restock', sub: 'paid in December', amt: 6000},
];
const BUFFER = 5000;
const cashAt = (t: number) => {
  let v = interpolate(t, [0.1, 1.1], [0, 18400], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  for (const r of ROWS) v -= r.amt * ramp(t, r.s + 0.12, 0.9);
  return v;
};

// ---- panels ----
const PANEL_H = 1010;
const Panel: React.FC<{children: React.ReactNode; bg: string; s: number; e: number; full?: boolean}> = ({children, bg, s, e, full}) => {
  const {t} = useT();
  if (t < s - 0.01 || t > e + 0.4) return null;
  const inP = s <= 0.01 ? 1 : ramp(t, s, 0.6);
  return <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: full ? 1920 : PANEL_H, background: bg, clipPath: `inset(0 0 ${(1 - inP) * 100}% 0 round 0 0 ${inP < 1 ? 40 : 0}px ${inP < 1 ? 40 : 0}px)`, WebkitMaskImage: full ? 'none' : 'linear-gradient(#000 86%, transparent)'}}>{children}</div>;
};

// ---- scene 2: audit sheet ----
const AuditSheet: React.FC = () => {
  const {t} = useT();
  const v = cashAt(t); const below = v < BUFFER - 1;
  const p = ramp(t, SC.auditIn + 0.1, 0.7);
  return <div style={{position: 'absolute', top: 96, left: 80, width: 920, background: '#fff', borderRadius: 22, boxShadow: shadow, padding: '26px 34px 18px', opacity: p, transform: `translateY(${(1 - p) * 70}px) rotate(${-1.5 + 1.5 * p}deg)`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.ink3}}>
      <span style={{color: S.teal}}><span style={{display: 'inline-block', width: 22, height: 22, borderRadius: 6, background: S.teal, marginRight: 10, verticalAlign: -4}} />Monday Numbers</span><span>Cash Leak Audit · sample store</span></div>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', margin: '16px 0 10px'}}>
      <div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.ink3}}>Cash in the bank after Black Friday</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 104, letterSpacing: -3, lineHeight: 1, color: below ? S.danger : S.ink, fontVariantNumeric: 'tabular-nums'}}>{gbp(v)}</div></div>
      <div style={{textAlign: 'right', fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.ink3}}>Example numbers<br />Buffer £5,000</div>
    </div>
    {ROWS.map((r, i) => {
      const q = ramp(t, r.s - 0.08, 0.75);
      const hl = interpolate(ramp(t, r.s, 1.8), [0, 0.15, 1], [0, 1, 0.2]);
      return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderTop: `2px solid ${S.mist}`, borderRadius: 12, background: `rgba(229,154,67,${0.22 * hl})`, opacity: 0.18 + 0.82 * q, transform: `translateX(${(1 - q) * 30}px)`}}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 18}}>
          <span style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.amber}}>{r.n}</span>
          <div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 42, color: S.ink, lineHeight: 1.05}}>{r.label}</div>
            <div style={{fontFamily: SF.body, fontSize: 24, color: S.ink3}}>{r.sub}</div></div></div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 46, color: S.danger, fontVariantNumeric: 'tabular-nums'}}>−£{r.amt.toLocaleString('en-GB')}</div>
      </div>;
    })}
    <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 19, color: S.ink3, marginTop: 8}}>Sample, fictional store · reporting and analysis, not advice</div>
    {(() => { const b = ramp(t, RESTOCK + 0.85, 0.45); return b > 0 && <div style={{position: 'absolute', top: 150, right: -20, transform: `rotate(5deg) scale(${0.7 + 0.3 * b})`, opacity: b, background: S.danger, color: '#fff', borderRadius: 14, padding: '10px 18px', fontFamily: SF.ui, fontWeight: 600, fontSize: 26, boxShadow: shadowNight}}>Below your buffer</div>; })()}
  </div>;
};

// ---- scene 3: cash forecast card (site hero style) ----
const WEEKS = ['1 Dec', '8 Dec', '15 Dec', '22 Dec', '29 Dec', '5 Jan', '12 Jan', '19 Jan', '26 Jan', '2 Feb', '9 Feb', '16 Feb', '23 Feb'];
const BAL = [18400, 18400, 12400, 11600, 10600, 9900, 5200, 5200, 5200, 5200, 2133, 2133, 2133];
const DROPS = [{w: 2, n: '04'}, {w: 4, n: '01'}, {w: 6, n: '02'}, {w: 10, n: '03'}];
const CashCard: React.FC = () => {
  const {t} = useT();
  const W = 820, H = 380, maxV = 20000;
  const X = (i: number) => (i / 12) * W; const Y = (v: number) => 20 + (H - 40) * (1 - v / maxV);
  let d = `M${X(0)},${Y(BAL[0])}`;
  for (let i = 1; i <= 12; i++) { const x0 = X(i - 1), x1 = X(i), y0 = Y(BAL[i - 1]), y1 = Y(BAL[i]); const m = (x1 - x0) * 0.5; d += ` C${x0 + m},${y0} ${x1 - m},${y1} ${x1},${y1}`; }
  const area = d + ` L${X(12)},${H} L0,${H} Z`;
  const card = ramp(t, SC.calIn + 0.05, 0.7);
  const prog = ramp(t, SC.calIn + 0.35, 1.15);
  const lowT = SC.calIn + 0.35 + 1.15 * 0.84;
  const low = ramp(t, lowT, 0.5);
  return <div style={{position: 'absolute', top: 150, left: 80, width: 920, background: '#fff', borderRadius: 26, boxShadow: shadowNight, padding: '30px 40px 26px', opacity: card, transform: `translateY(${(1 - card) * 60}px)`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.ink3}}><span>Cash in the bank · next 13 weeks</span><span>Sample store</span></div>
    <div style={{display: 'flex', alignItems: 'baseline', gap: 18, margin: '8px 0 18px'}}>
      <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 64, color: S.ink, letterSpacing: -1.5}}>Dec → Feb</div>
      <div style={{opacity: low, transform: `scale(${0.85 + 0.15 * low})`, background: '#FBEBD8', color: S.amberInk || '#8A4E0E', borderRadius: 30, padding: '6px 18px', fontFamily: SF.ui, fontWeight: 600, fontSize: 26}}><span style={{display: 'inline-block', width: 12, height: 12, borderRadius: 6, background: S.amberLit, marginRight: 10, verticalAlign: 2}} />Low £2,133 · w/c 9 Feb</div>
    </div>
    <svg width={W} height={H + 40} style={{overflow: 'visible'}}>
      <defs>
        <clipPath id="rev"><rect x={0} y={-40} width={W * prog} height={H + 80} /></clipPath>
        <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={S.teal} stopOpacity={0.16} /><stop offset="1" stopColor={S.teal} stopOpacity={0} /></linearGradient>
      </defs>
      <line x1={0} x2={W} y1={Y(BUFFER)} y2={Y(BUFFER)} stroke={S.line2} strokeWidth={2.5} strokeDasharray="8 9" />
      <text x={W} y={Y(BUFFER) - 10} textAnchor="end" fontFamily="Instrument Sans" fontWeight={600} fontSize={22} fill={S.ink3}>£5,000 buffer</text>
      <g clipPath="url(#rev)">
        <path d={area} fill="url(#fill)" />
        <path d={d} fill="none" stroke={S.teal} strokeWidth={6} strokeLinecap="round" />
      </g>
      {DROPS.map((dr, i) => { const q = interpolate(prog * 12, [dr.w - 0.3, dr.w + 0.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const x = X(dr.w - 0.5), y = Y((BAL[dr.w - 1] + BAL[dr.w]) / 2);
        return i < 3 && <g key={i} opacity={q} transform={`translate(${x + 26},${y - 6}) scale(${0.7 + 0.3 * q})`}><circle r={19} fill={S.teal50} stroke={S.teal} strokeWidth={2} /><text y={7} textAnchor="middle" fontFamily="Instrument Sans" fontWeight={600} fontSize={19} fill={S.teal}>{dr.n}</text></g>; })}
      <g opacity={low} transform={`translate(${X(10)},${Y(2133)})`}><circle r={22 * (1 - low) + 11} fill={S.amberLit} opacity={0.25 * (1 - low) + 0.2} /><circle r={11} fill={S.amberLit} stroke="#fff" strokeWidth={4} /></g>
      {['Dec', 'Jan', 'Feb'].map((m, i) => <text key={m} x={X([0, 4.3, 9.1][i])} y={H + 32} fontFamily="Instrument Sans" fontWeight={600} fontSize={24} fill={S.ink3}>{m}</text>)}
    </svg>
    <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 20, color: S.ink3, marginTop: 6}}>Example numbers · numbered dots match the audit rows</div>
  </div>;
};

// ---- scene 4: full-screen CTA ----
const CTA: React.FC = () => {
  const {t} = useT();
  const s0 = SC.ctaIn;
  const typed = 'SHEET'.slice(0, Math.max(0, Math.min(5, Math.floor((t - (s0 + 0.45)) / 0.1))));
  const h1 = ramp(t, s0 + 0.15, 0.8); const box = ramp(t, s0 + 0.3, 0.7); const card = ramp(t, at('sheet', 2) - 0.15, 0.8); const sign = ramp(t, 22.6, 0.8);
  return <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
    <div style={{opacity: h1, transform: `translateY(${(1 - h1) * 30}px)`, filter: `blur(${(1 - h1) * 8}px)`, fontFamily: SF.display, fontWeight: 500, fontSize: 96, letterSpacing: -3, lineHeight: 1.02}}>
      <div style={{color: S.linen}}>Comment <span style={{color: S.amberLit}}>SHEET</span></div>
      <div style={{color: S.onNight2}}>for the free cash sheet</div></div>
    <div style={{marginTop: 60, opacity: box, transform: `translateY(${(1 - box) * 30}px)`, background: '#fff', borderRadius: 44, padding: '24px 32px', display: 'flex', alignItems: 'center', gap: 22, boxShadow: shadowNight}}>
      <div style={{width: 60, height: 60, borderRadius: 30, background: S.teal50, flexShrink: 0}} />
      <div style={{flex: 1, fontFamily: SF.ui, fontWeight: 600, fontSize: 46, color: typed ? S.ink : S.ink3}}>{typed || 'Add a comment…'}<span style={{opacity: Math.floor(t * 3) % 2 ? 1 : 0, color: S.teal}}>|</span></div>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 34, color: typed.length === 5 ? S.teal : S.line2}}>Post</div>
    </div>
    <div style={{marginTop: 44, opacity: card, transform: `translateY(${(1 - card) * 50}px) rotate(${-1.5 * card}deg)`, background: '#fff', borderRadius: 24, boxShadow: shadowNight, padding: 28, display: 'flex', gap: 28, alignItems: 'center'}}>
      <div style={{width: 250, height: 180, borderRadius: 12, border: `2px solid ${S.mist}`, background: `repeating-linear-gradient(0deg, ${S.mist} 0 2px, transparent 2px 30px), repeating-linear-gradient(90deg, ${S.mist} 0 2px, transparent 2px 62px)`, position: 'relative'}}>
        <svg width={250} height={180} style={{position: 'absolute'}}><path d="M10,40 C60,40 60,80 100,85 C140,90 150,130 180,132 C210,134 220,140 240,140" stroke={S.teal} strokeWidth={5} fill="none" /><circle cx={180} cy={132} r={9} fill={S.amberLit} stroke="#fff" strokeWidth={3} /></svg></div>
      <div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 26, color: S.amber}}>FREE · Excel</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 54, color: S.ink, lineHeight: 1.05, letterSpacing: -1}}>The cash sheet</div>
        <div style={{fontFamily: SF.body, fontSize: 27, color: S.ink3}}>Map every wave, week by week</div></div>
    </div>
    <div style={{marginTop: 90, opacity: sign, display: 'flex', alignItems: 'center', gap: 22}}>
      <div style={{width: 64, height: 64, borderRadius: 16, background: S.linen, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SF.display, fontWeight: 600, fontSize: 36, color: S.teal}}>M</div>
      <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 46, color: S.linen, letterSpacing: -1, lineHeight: 1.1}}>Your real cash,<br /><span style={{color: S.onNight2}}>every Monday.</span></div>
    </div>
  </AbsoluteFill>;
};

// ---- sound design (bundled CC0 library: Kenney + Freesound) ----
type Cue = [number, string, number];
export const CUES: Cue[] = [
  [0.0, 'subhit', 0.55], [0.05, 'pop', 0.22],
  [SC.auditIn - 0.1, 'whoosh', 0.3],
  ...ROWS.map((r): Cue => [r.s - 0.04, 'click', 0.22]),
  [T.never - 1.49, 'riser', 0.32], [T.never - 0.01, 'subhit', 0.6], [T.never - 0.01, 'deepimpact', 0.42],
  [RESTOCK + 0.85, 'heartbeat', 0.35],
  [SC.calIn - 0.1, 'sweep', 0.28],
  [SC.ctaIn - 0.1, 'whoosh', 0.28], [SC.ctaIn + 0.45, 'typing', 0.26], [at('sheet', 2) - 0.15, 'pop', 0.25], [22.6, 'confirm', 0.22],
];
const Sfx: React.FC = () => {
  const {fps} = useVideoConfig();
  return <>{CUES.map(([s, f, v], i) => <Sequence key={i} from={Math.max(0, Math.round(s * fps))} durationInFrames={Math.round((f === 'typing' ? 0.55 : 2.6) * fps)}><Audio src={staticFile(`sfx/${f}.wav`)} volume={v} /></Sequence>)}</>;
};

export const FINAL_FRAMES = Math.ceil(DUR * 30) + 36;
export const Final: React.FC = () => {
  const {t} = useT();
  const beats = [0, T.returns, T.card - 0.25, T.vat, T.never, RESTOCK, PUT, COMMENT];
  let bi = 0; beats.forEach((b, i) => { if (t >= b - 0.02) bi = i; });
  const zoom = bi % 2 ? 1.07 : 1.0;
  const paper = t >= SC.auditIn && t < SC.calIn;
  return <AbsoluteFill style={{background: S.night3}}>
    <AbsoluteFill style={{top: 820, overflow: 'hidden'}}><div style={{position: 'absolute', top: -420, transform: `scale(${zoom})`, transformOrigin: '540px 880px'}}><Face /></div></AbsoluteFill>
    <Panel bg={nightBg} s={0} e={SC.auditIn + 0.45}>
      <div style={{position: 'absolute', top: 150, left: 80, width: 920}}><HookText size={98} /><div style={{marginTop: 44}}><HookPicture w={560} /></div></div>
    </Panel>
    <Panel bg={S.paper} s={SC.auditIn} e={SC.calIn + 0.45}><AuditSheet /></Panel>
    <Panel bg={nightBg} s={SC.calIn} e={SC.ctaIn + 0.6}><CashCard /></Panel>
    <Panel bg={nightBg} s={SC.ctaIn} e={99} full><CTA /></Panel>
    {t < SC.ctaIn + 0.2 && <Cap y={paper ? 950 : 900} style={paper ? 'light' : 'night'} />}
    <Glow s={T.never} />
    <Sfx />
  </AbsoluteFill>;
};
