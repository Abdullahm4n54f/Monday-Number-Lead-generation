import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, interpolate, useVideoConfig} from 'remotion';
import {S, SF, shadow, shadowNight, nightBg} from './site';
import {useT, ramp, gbp, T, Face, HookPicture, HookText, Cap, Glow} from './V2';
import {at, DUR} from './words';

// ---- timing (seconds, cut timeline) ----
const RESTOCK = at('restock');
const PUT = 17.66; const COMMENT = 19.72;
const SC = {auditIn: T.returns - 0.12, calIn: PUT - 0.1, ctaIn: COMMENT - 0.08};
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
const Panel: React.FC<{children: React.ReactNode; bg: string; s: number; e: number}> = ({children, bg, s, e}) => {
  const {t} = useT();
  if (t < s - 0.01 || t > e + 0.4) return null;
  const inP = s <= 0.01 ? 1 : ramp(t, s, 0.45);
  return <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: PANEL_H, background: bg, clipPath: `inset(0 0 ${(1 - inP) * 100}% 0 round 0 0 ${inP < 1 ? 40 : 0}px ${inP < 1 ? 40 : 0}px)`, WebkitMaskImage: 'linear-gradient(#000 86%, transparent)'}}>{children}</div>;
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
      const q = ramp(t, r.s - 0.05, 0.5);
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

// ---- scene 3: date-accurate cash line ----
const WEEKS = ['1 Dec', '8 Dec', '15 Dec', '22 Dec', '29 Dec', '5 Jan', '12 Jan', '19 Jan', '26 Jan', '2 Feb', '9 Feb', '16 Feb', '23 Feb'];
const BAL = [18400, 18400, 12400, 11600, 10600, 9900, 5200, 5200, 5200, 5200, 2133, 2133, 2133];
const DROPS = [{w: 2, txt: 'Restock −£6,000'}, {w: 4, txt: 'Returns −£2,500'}, {w: 6, txt: 'Ad card −£4,700'}, {w: 10, txt: 'VAT (7 Feb) −£3,067'}];
const CashCalendar: React.FC = () => {
  const {t} = useT();
  const W = 900, H = 470, x0 = 0, maxV = 20000;
  const X = (i: number) => x0 + (i / 12) * W; const Y = (v: number) => H - (v / maxV) * H;
  const prog = ramp(t, SC.calIn + 0.15, 1.2) * 12; // weeks revealed
  const pts: string[] = [];
  for (let i = 0; i <= 12; i++) {
    if (i > prog + 1) break;
    const xi = X(Math.min(i, prog)); const v = BAL[Math.min(i, BAL.length - 1)];
    if (i === 0) pts.push(`M${X(0)},${Y(BAL[0])}`);
    else { pts.push(`L${X(Math.min(i, prog))},${Y(BAL[i - 1])}`); if (i <= prog) pts.push(`L${X(i)},${Y(v)}`); }
  }
  const lowShow = ramp(t, SC.calIn + 0.15 + 1.2 * (10 / 12), 0.5);
  const title = ramp(t, SC.calIn, 0.5);
  return <div style={{position: 'absolute', top: 110, left: 90}}>
    <div style={{opacity: title, transform: `translateY(${(1 - title) * 20}px)`}}>
      <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 70, color: S.linen, letterSpacing: -2, lineHeight: 1.02}}>Your cash, week by week</div>
      <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 70, color: S.onNight2, letterSpacing: -2, lineHeight: 1.02}}>1 Dec → 23 Feb</div>
    </div>
    <svg width={W + 40} height={H + 90} style={{marginTop: 60, overflow: 'visible'}}>
      <line x1={0} x2={W} y1={Y(BUFFER)} y2={Y(BUFFER)} stroke="rgba(246,243,238,.35)" strokeWidth={3} strokeDasharray="10 10" />
      <text x={0} y={Y(BUFFER) + 34} textAnchor="start" fontFamily="Instrument Sans" fontWeight={600} fontSize={24} fill={S.onNight2}>£5,000 buffer</text>
      {WEEKS.map((w, i) => i % 2 === 0 && <text key={i} x={X(i)} y={H + 44} textAnchor="middle" fontFamily="Instrument Sans" fontWeight={600} fontSize={22} fill={S.onNight2} opacity={0.8}>{w}</text>)}
      <path d={pts.join(' ')} fill="none" stroke={S.linen} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      {DROPS.map((d, i) => { const q = interpolate(prog, [d.w - 0.2, d.w + 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const lx = Math.min(Math.max(X(d.w), 130), W - 130); const ly = i === 1 ? Y(BAL[d.w]) + 46 : Y(BAL[d.w - 1]) - 44;
        return <g key={i} opacity={q} transform={`translate(${lx},${ly + (1 - q) * 14})`}>
          <rect x={-130} y={-25} width={260} height={50} rx={12} fill="#fff" /><text x={0} y={9} textAnchor="middle" fontFamily="Funnel Display" fontWeight={600} fontSize={24} fill={S.ink}>{d.txt}</text></g>; })}
      <g opacity={lowShow} transform={`translate(${X(10)},${Y(2133)})`}>
        <circle r={16 + 8 * (1 - lowShow)} fill={S.amberLit} stroke="#fff" strokeWidth={5} />
        <text x={-28} y={62} textAnchor="end" fontFamily="Funnel Display" fontWeight={600} fontSize={40} fill={S.amberLit}>Lowest £2,133</text>
      </g>
    </svg>
    <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 20, color: S.onNight2, opacity: 0.8, marginTop: -10}}>Example numbers · only these four waves shown</div>
  </div>;
};

// ---- scene 4: CTA ----
const CTA: React.FC = () => {
  const {t} = useT();
  const typed = 'SHEET'.slice(0, Math.max(0, Math.min(5, Math.floor((t - (SC.ctaIn + 0.2)) / 0.09))));
  const inP = ramp(t, SC.ctaIn, 0.5); const card = ramp(t, at('sheet', 2) - 0.1, 0.6); const sign = ramp(t, 22.3, 0.5);
  return <div style={{position: 'absolute', top: 120, left: 90, width: 900}}>
    <div style={{opacity: inP, transform: `translateY(${(1 - inP) * 30}px)`, background: '#fff', borderRadius: 40, padding: '22px 30px', display: 'flex', alignItems: 'center', gap: 20, boxShadow: shadowNight}}>
      <div style={{width: 56, height: 56, borderRadius: 28, background: S.teal50, flexShrink: 0}} />
      <div style={{flex: 1, fontFamily: SF.ui, fontWeight: 600, fontSize: 44, color: typed ? S.ink : S.ink3}}>{typed || 'Add a comment…'}<span style={{opacity: Math.floor(t * 3) % 2 ? 1 : 0, color: S.teal}}>|</span></div>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 32, color: typed.length === 5 ? S.teal : S.line2}}>Post</div>
    </div>
    <div style={{marginTop: 40, opacity: card, transform: `translateY(${(1 - card) * 60}px) rotate(${-2 * card}deg)`, background: '#fff', borderRadius: 22, boxShadow: shadowNight, padding: 26, display: 'flex', gap: 26, alignItems: 'center'}}>
      <div style={{width: 230, height: 170, borderRadius: 12, border: `2px solid ${S.mist}`, background: `repeating-linear-gradient(0deg, ${S.mist} 0 2px, transparent 2px 28px), repeating-linear-gradient(90deg, ${S.mist} 0 2px, transparent 2px 56px)`, position: 'relative'}}>
        <svg width={230} height={170} style={{position: 'absolute'}}><path d="M10,40 L60,40 L60,80 L110,90 L150,130 L220,140" stroke={S.teal} strokeWidth={5} fill="none" /><circle cx={150} cy={130} r={8} fill={S.amberLit} /></svg></div>
      <div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.amber}}>FREE · Excel</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 50, color: S.ink, lineHeight: 1.05, letterSpacing: -1}}>The cash sheet</div>
        <div style={{fontFamily: SF.body, fontSize: 26, color: S.ink3}}>Map every wave, week by week</div></div>
    </div>
    <div style={{marginTop: 46, opacity: sign, fontFamily: SF.display, fontWeight: 500, fontSize: 56, color: S.linen, letterSpacing: -1.5, lineHeight: 1.05}}>Your real cash,<br /><span style={{color: S.onNight2}}>every Monday.</span></div>
  </div>;
};

// ---- sound design (bundled CC0 library: Kenney + Freesound) ----
type Cue = [number, string, number];
const CUES: Cue[] = [
  [0.02, 'pop', 0.45], [0.05, 'bass1', 0.55], [T.money, 'tick3', 0.35], [T.leaves - 0.05, 'lowboom', 0.35],
  [SC.auditIn - 0.07, 'whoosh1', 0.35],
  ...ROWS.flatMap((r, i): Cue[] => [[r.s - 0.03, i % 2 ? 'tick1' : 'tick2', 0.5], [r.s + 0.12, i % 2 ? 'bass2' : 'bass1', 0.55]]),
  [T.never - 0.02, 'cine', 0.45], [RESTOCK + 0.85, 'drama', 0.4],
  [SC.calIn - 0.07, 'whoosh2', 0.35],
  ...DROPS.map((d): Cue => [SC.calIn + 0.15 + 1.2 * (d.w / 12) - 0.05, 'tick1', 0.45]),
  [SC.calIn + 0.15 + 1.2 * (10 / 12), 'lowboom', 0.5],
  [SC.ctaIn - 0.07, 'whoosh1', 0.3], [SC.ctaIn + 0.2, 'typing', 0.22], [at('sheet', 2) - 0.1, 'pop', 0.4], [22.3, 'ding', 0.4],
];
const Sfx: React.FC = () => {
  const {fps} = useVideoConfig();
  return <>{CUES.map(([s, f, v], i) => <Sequence key={i} from={Math.max(0, Math.round(s * fps))} durationInFrames={Math.round((f === 'typing' ? 0.6 : 4) * fps)}><Audio src={staticFile(`sfx/${f}.ogg`)} volume={v} /></Sequence>)}</>;
};

export const FINAL_FRAMES = Math.ceil(DUR * 30) + 12;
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
    <Panel bg={nightBg} s={SC.calIn} e={SC.ctaIn + 0.45}><CashCalendar /></Panel>
    <Panel bg={nightBg} s={SC.ctaIn} e={99}><CTA /></Panel>
    <Cap y={paper ? 950 : 900} style={paper ? 'light' : 'night'} />
    <Glow s={T.never} />
    <Sfx />
  </AbsoluteFill>;
};
