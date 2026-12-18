import React from 'react';
import {AbsoluteFill, OffthreadVideo, Img, staticFile, interpolate, spring, Sequence, useCurrentFrame, useVideoConfig, getStaticFiles} from 'remotion';
import {S, SF, EASE, shadow, shadowNight, nightBg} from './site';
import {at, WORDS, clean, CHUNKS, KEY} from './words';

export const useT = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); return {f, fps, t: f / fps}; };
export const ramp = (t: number, s: number, d = 0.6) => interpolate(t, [s, s + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
export const gbp = (v: number) => '£' + Math.round(v).toLocaleString('en-GB');
export const T = {
  money: at('money'), leaves: at('leaves'), returns: at('Returns'), card: at('card'), statement: at('statement'),
  vat: at('VAT', 1), sixth: at('sixth'), never: at('never'), yours: at('yours'),
};
const WAVES = [
  {key: 'returns', s: T.returns, label: 'Returns', sub: '2–4 weeks later', amt: 2500},
  {key: 'ad', s: T.card - 0.25, label: 'Ad card', sub: 'next month’s statement', amt: 4700},
  {key: 'vat', s: T.sixth, label: 'VAT', sub: '1/6 of every UK sale', amt: 3067},
];
const cashAt = (t: number) => {
  let v = interpolate(t, [0.15, 1.2], [0, 18400], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
  for (const w of WAVES) v -= w.amt * ramp(t, w.s + 0.1, 0.9);
  return v;
};

// ---------- shared pieces ----------
export const Face: React.FC<{style?: React.CSSProperties; scale?: number; src?: string}> = ({style, scale = 1, src = 'face.mp4'}) => (
  <OffthreadVideo src={staticFile(src)} style={{width: 1080 * scale, height: 1920 * scale, ...style}} />
);
const hasHookImg = getStaticFiles().some((f) => f.name === 'hook.png');

// HOOK PICTURE: user's image if public/hook.png exists, else a site-style sales card placeholder
export const HookPicture: React.FC<{w?: number; dark?: boolean}> = ({w = 520}) => {
  const {t} = useT();
  const p = ramp(t, 0.05, 0.7);
  const v = interpolate(t, [0.1, 1.1], [0, 18400], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});
  const box: React.CSSProperties = {width: w, transform: `translateY(${(1 - p) * 40}px) rotate(${-3 + p * 1.5}deg) scale(${0.9 + 0.1 * p})`, opacity: p, borderRadius: 22, boxShadow: shadowNight, overflow: 'hidden', background: '#fff'};
  if (hasHookImg) return <div style={box}><Img src={staticFile('hook.png')} style={{width: '100%', display: 'block'}} /></div>;
  const bars = [22, 30, 26, 38, 44, 100, 92, 70];
  return <div style={{...box, padding: '26px 30px'}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SF.ui, fontWeight: 600, fontSize: 24, color: S.ink3}}><span>Black Friday weekend</span><span style={{color: '#2E7D5B'}}>▲ 212%</span></div>
    <div style={{fontFamily: SF.display, fontWeight: 700, fontSize: Math.round(w * 0.15), color: S.ink, letterSpacing: -2, marginTop: 4, fontVariantNumeric: 'tabular-nums'}}>{gbp(v)}</div>
    <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 22, color: S.ink3, marginTop: -4}}>Total sales · sample store</div>
    <div style={{display: 'flex', alignItems: 'flex-end', gap: 10, height: Math.round(w * 0.15), marginTop: 16}}>
      {bars.map((b, i) => <div key={i} style={{flex: 1, height: `${b * ramp(t, 0.15 + i * 0.06, 0.5)}%`, borderRadius: 6, background: i >= 5 ? S.teal : S.mist}} />)}
    </div>
  </div>;
};

// hook text: bold, highlighted key words (amber marker on "Black Friday", amber "money", serif "leaves")
export const HookText: React.FC<{size?: number; align?: 'left' | 'center'; onLight?: boolean}> = ({size = 96, align = 'left', onLight}) => {
  const {t} = useT();
  const words = WORDS.filter((w) => w.s < T.returns - 0.05);
  const W = (i: number) => words[i];
  const pin = (w: typeof words[0], d = 0.4) => ramp(t, (w ? w.s : 0) - 0.08, d);
  const span = (i: number, st: React.CSSProperties = {}) => { const w = W(i); if (!w) return null; const p = pin(w);
    return <span key={i} style={{display: 'inline-block', marginRight: '0.22em', opacity: p, transform: `translateY(${(1 - p) * 18}px)`, ...st}}>{clean(w.t)}{i === 4 ? '.' : ''}</span>; };
  const mark = ramp(t, 0.1, 0.5);
  const base = onLight ? S.ink : S.linen; const soft = onLight ? S.ink3 : S.onNight2;
  return <div style={{fontFamily: SF.display, letterSpacing: -2.5, textAlign: align, lineHeight: 1.04}}>
    <div style={{position: 'relative', display: 'inline-block', fontWeight: 800, fontSize: size * 1.16, color: S.ink, padding: '0 0.12em', marginLeft: '-0.12em'}}>
      <div style={{position: 'absolute', left: 0, top: '12%', bottom: '6%', width: `${mark * 100}%`, background: S.amberLit, borderRadius: 10, transform: 'rotate(-1.2deg)'}} />
      <span style={{position: 'relative'}}>{span(0, {marginRight: '0.22em'})}{span(1, {marginRight: 0})}</span>
    </div>
    <div style={{fontWeight: 700, fontSize: size, color: base, marginTop: size * 0.08}}>{span(2)}{span(3)}{span(4, {color: S.amberLit})}</div>
    <div style={{fontWeight: 500, fontSize: size * 0.8, color: soft, marginTop: size * 0.04}}>{span(5)}{span(6)}{span(7)}{span(8, {fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontWeight: 400, fontSize: '1.14em', color: S.amberLit, WebkitTextStroke: `${size * 0.024}px ${S.amberLit}`, letterSpacing: 0})}</div>
  </div>;
};

// captions: editorial "Claude-creator" style - bold sans + amber serif-italic key word, on a pill
export const Cap: React.FC<{y: number; size?: number; style?: 'night' | 'light' | 'clean'}> = ({y, size = 64, style = 'light'}) => {
  const {t} = useT();
  if (t < T.returns - 0.05 && style !== 'clean') return null;
  const c = CHUNKS.find((k) => t >= k.s && t < k.e); if (!c) return null;
  const p = ramp(t, c.s - 0.03, 0.22);
  const lines = c.br && c.br > 0 ? [c.words.slice(0, c.br), c.words.slice(c.br)] : [c.words];
  const longest = Math.max(...lines.map((l) => l.map((w) => clean(w.t)).join(' ').length));
  const sz = size * Math.min(1, 25 / Math.max(1, longest));
  const light = style !== 'night';
  const word = (w: typeof c.words[0], i: number) => {
    const k = KEY.has(clean(w.t).toLowerCase()); const on = t >= w.s - 0.02;
    const txt = w.t.replace(/[,]/g, '').replace(/\.$/, '');
    if (k) { const col = on ? (light ? '#B5600C' : S.amberLit) : (light ? '#D2AE86' : '#9FB8BE');
      return <span key={i} style={{fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontSize: sz * 1.08, lineHeight: 0.95, color: col, WebkitTextStroke: `${sz * 0.034}px ${col}`, letterSpacing: 0.5}}>{txt}</span>; }
    return <span key={i} style={{fontFamily: SF.ui, fontWeight: 700, fontSize: sz, letterSpacing: -0.5, lineHeight: 1, color: on ? (light ? S.ink : S.linen) : (light ? '#8A8A8A' : '#7FA3AB')}}>{txt}</span>;
  };
  return <div style={{position: 'absolute', bottom: 1920 - y, width: 1080, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 14}px) scale(${0.96 + 0.04 * p})`}}>
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: sz * 0.14, padding: `${sz * 0.18}px ${sz * 0.44}px`, borderRadius: sz * 0.32,
      background: light ? 'rgba(250,248,244,0.96)' : 'rgba(10,56,70,0.82)', boxShadow: light ? shadow : '0 10px 30px rgba(5,25,31,.35)'}}>
      {lines.map((l, li) => <div key={li} style={{display: 'flex', alignItems: 'baseline', gap: sz * 0.26}}>{l.map(word)}</div>)}
    </div>
  </div>;
};

export const Glow: React.FC<{s: number; color?: string}> = ({s, color = '229,154,67'}) => {
  const {t} = useT();
  const o = interpolate(t, [s - 0.05, s + 0.12, s + 0.7], [0, 0.6, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o, background: `radial-gradient(circle at 50% 40%, rgba(${color},.75), rgba(${color},0) 65%)`, mixBlendMode: 'screen'}} />;
};

// Monday email card (site hero component)
const EmailCard: React.FC<{w?: number}> = ({w = 900}) => {
  const {t} = useT();
  const v = cashAt(t);
  const p = ramp(t, T.returns - 0.35, 0.8);
  return <div style={{width: w, background: '#fff', borderRadius: 26, boxShadow: shadowNight, overflow: 'hidden', opacity: p, transform: `translateY(${(1 - p) * 80}px) scale(${0.94 + 0.06 * p})`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', padding: '22px 30px 0', fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.ink3}}>
      <span style={{color: S.ink}}><span style={{display: 'inline-block', width: 26, height: 26, borderRadius: 6, background: S.teal, marginRight: 10, verticalAlign: -5}} />Monday Numbers</span><span>Mon 5 Jan, 07:00</span></div>
    <div style={{padding: '8px 30px 16px', fontFamily: SF.display, fontWeight: 600, fontSize: 30, color: S.ink, borderBottom: `2px solid ${S.mist}`}}>Sample store: your cash after Black Friday</div>
    <div style={{padding: '18px 30px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
      <div><div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 22, color: S.ink3}}>Cash in the bank</div>
        <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 96, color: t > T.sixth + 0.4 ? S.danger : S.ink, letterSpacing: -2, fontVariantNumeric: 'tabular-nums', lineHeight: 1}}>{gbp(v)}</div></div>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.ink3, textAlign: 'right'}}>Example numbers</div>
    </div>
    {WAVES.map((wv, i) => {
      const q = ramp(t, wv.s, 0.55);
      return <div key={i} style={{display: 'flex', justifyContent: 'space-between', padding: '14px 30px', borderTop: `2px solid ${S.mist}`, fontFamily: SF.body, fontSize: 30, opacity: q, transform: `translateX(${(1 - q) * 40}px)`, background: interpolate(ramp(t, wv.s, 1.2), [0, 0.3, 1], [0, 1, 0]) > 0.01 ? `rgba(229,154,67,${0.18 * interpolate(ramp(t, wv.s, 1.2), [0, 0.3, 1], [0, 1, 0])})` : 'transparent'}}>
        <span style={{color: S.ink, fontWeight: 700}}>{wv.label} <span style={{fontWeight: 400, color: S.ink3, fontSize: 24}}>· {wv.sub}</span></span>
        <span style={{color: S.danger, fontWeight: 700, fontVariantNumeric: 'tabular-nums'}}>−{gbp(wv.amt).slice(1) ? '£' + wv.amt.toLocaleString('en-GB') : ''}</span></div>;
    })}
    <div style={{height: 18}} />
  </div>;
};

// 13-week cash line with dips and amber low dot (site sparkline)
const CashLine: React.FC<{w: number; h: number; onNight?: boolean}> = ({w, h, onNight}) => {
  const {t} = useT();
  const pts: [number, number][] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const x = i / N; let y = 0.25 + 0.04 * Math.sin(i / 7);
    for (const [cx, d] of [[0.3, 0.14], [0.55, 0.22], [0.82, 0.17]] as [number, number][]) y += d * Math.max(0, 1 - Math.abs(x - cx) / 0.06) * 0.5 + (x > cx ? d * 0.5 : 0);
    pts.push([x * w, y * h]);
  }
  const draw = ramp(t, T.returns - 0.4, 1.0);
  const reveal = (s: number) => ramp(t, s, 0.8);
  const visibleX = (() => { let x = 0.22 * draw; WAVES.forEach((wv, i) => { x = Math.max(x, [0.22, 0.45, 0.72][i] + 0.28 * reveal(wv.s) * (i === 2 ? 1 : 0.8)); }); return Math.min(1, x); })();
  const d = pts.filter(([x]) => x <= visibleX * w).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const lineC = onNight ? S.linen : S.teal;
  const last = pts.filter(([x]) => x <= visibleX * w).slice(-1)[0] || [0, 0];
  return <svg width={w} height={h + 60} style={{overflow: 'visible'}}>
    <line x1={0} x2={w} y1={h * 0.92} y2={h * 0.92} stroke={onNight ? 'rgba(246,243,238,.25)' : S.line2} strokeDasharray="8 10" strokeWidth={3} />
    <text x={w} y={h * 0.92 - 12} textAnchor="end" fontFamily="Instrument Sans" fontWeight={600} fontSize={22} fill={onNight ? S.onNight2 : S.ink3}>£5,000 buffer</text>
    <path d={d} fill="none" stroke={lineC} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    {WAVES.map((wv, i) => {
      const q = reveal(wv.s); const x = [0.3, 0.55, 0.82][i] * w; const y = pts[Math.round([0.3, 0.55, 0.82][i] * N)][1];
      return <g key={i} opacity={q} transform={`translate(${x},${y - 30 - (1 - q) * 20})`}>
        <rect x={-135} y={i % 2 ? 26 : -78} width={270} height={62} rx={14} fill={onNight ? '#fff' : S.teal} />
        <text x={0} y={i % 2 ? 67 : -37} textAnchor="middle" fontFamily="Funnel Display" fontWeight={600} fontSize={30} fill={onNight ? S.ink : S.linen}>{wv.label} −£{wv.amt.toLocaleString('en-GB')}</text>
      </g>;
    })}
    <circle cx={last[0]} cy={last[1]} r={13} fill={S.amberLit} stroke="#fff" strokeWidth={4} opacity={draw} />
  </svg>;
};

const Punch = (t: number) => { const marks = [0, T.returns, T.card - 0.25, T.vat, T.never]; let idx = 0; marks.forEach((m, i) => { if (t >= m - 0.02) idx = i; }); return idx % 2 ? 1.12 : 1.0; };

// ================= STYLE 1: Monday Email split =================
export const V1: React.FC = () => {
  const {t} = useT();
  return <AbsoluteFill style={{background: S.night3}}>
    <AbsoluteFill style={{top: 820}}><Face style={{position: 'absolute', top: -420}} /></AbsoluteFill>
    <AbsoluteFill style={{height: 1060, background: nightBg, WebkitMaskImage: 'linear-gradient(#000 82%, transparent)'}} />
    <div style={{position: 'absolute', top: 150, left: 80, width: 920, opacity: 1 - ramp(t, T.returns - 0.4, 0.4)}}>
      <HookText size={98} />
      <div style={{marginTop: 44}}><HookPicture w={560} /></div>
    </div>
    <div style={{position: 'absolute', top: 170, left: 90}}><EmailCard w={900} /></div>
    <Cap y={885} />
    <Glow s={T.never} />
  </AbsoluteFill>;
};

// ================= STYLE 2: Night insert cards =================
const NightCard: React.FC<{k: string; big: string; sub: string; bigSize?: number}> = ({k, big, sub, bigSize = 220}) => {
  const {f, fps} = useT(); const t = f / fps;
  const p = ramp(t, 0, 0.5);
  return <AbsoluteFill style={{background: nightBg, padding: '0 90px', justifyContent: 'center', opacity: ramp(t, 0, 0.12)}}>
    <div style={{position: 'absolute', top: 200, left: 90, fontFamily: SF.ui, fontWeight: 600, fontSize: 30, color: S.onNight2, letterSpacing: 1}}><span style={{display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: S.amberLit, marginRight: 14}} />{k}</div>
    <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: bigSize, color: S.linen, letterSpacing: -6, lineHeight: 0.95, transform: `translateY(${(1 - p) * 60}px)`, filter: `blur(${(1 - p) * 12}px)`}}>{big}</div>
    <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 76, color: S.onNight2, letterSpacing: -1.5, marginTop: 20, opacity: ramp(t, 0.15, 0.5)}}>{sub}</div>
    <div style={{position: 'absolute', bottom: 360, left: 90, fontFamily: SF.ui, fontWeight: 500, fontSize: 26, color: S.onNight2, opacity: 0.8}}>Example numbers</div>
  </AbsoluteFill>;
};
export const V2: React.FC = () => {
  const {t, fps} = useT();
  const fr = (s: number) => Math.round(s * fps);
  const cards = [
    {s: T.returns, d: 1.3, k: 'Wave 01 of 04', big: 'Returns', sub: '2–4 weeks later'},
    {s: T.card - 0.25, d: 1.1, k: 'Wave 02 of 04', big: 'Ad card', sub: 'next month’s statement'},
    {s: T.sixth - 0.15, d: 1.7, k: 'Wave 03 of 04', big: '1/6', sub: 'of every UK sale was VAT', bigSize: 340},
  ];
  return <AbsoluteFill style={{background: '#000'}}>
    <AbsoluteFill style={{transform: `scale(${Punch(t)})`, transformOrigin: '50% 36%'}}><Face /></AbsoluteFill>
    <AbsoluteFill style={{background: 'linear-gradient(rgba(10,56,70,.0) 55%, rgba(10,56,70,.55))'}} />
    <div style={{position: 'absolute', top: 140, left: 80, right: 80, opacity: 1 - ramp(t, T.returns - 0.3, 0.3)}}>
      <div style={{display: 'flex', justifyContent: 'flex-start'}}><HookPicture w={500} /></div>
    </div>
    <div style={{position: 'absolute', top: 1400, left: 80, right: 80, opacity: 1 - ramp(t, T.returns - 0.3, 0.3)}}><HookText size={86} /></div>
    <Cap y={1440} size={72} />
    {cards.map((c, i) => <Sequence key={i} from={fr(c.s - 0.04)} durationInFrames={fr(c.d)}><NightCard {...c} /></Sequence>)}
    <Glow s={T.never} />
  </AbsoluteFill>;
};

// ================= STYLE 3: Floating cards over face (Robert x site) =================
const Chip: React.FC<{s: number; label: string; sub: string; amt: number; rot: number; x: number; y: number}> = ({s, label, sub, amt, rot, x, y}) => {
  const {t} = useT(); const p = ramp(t, s, 0.7);
  if (t < s - 0.05) return null;
  return <div style={{position: 'absolute', left: x, top: y + (1 - p) * 60, opacity: p, transform: `rotate(${rot * p}deg)`, background: '#fff', borderRadius: 20, boxShadow: shadowNight, padding: '18px 26px', display: 'flex', alignItems: 'center', gap: 18}}>
    <div style={{width: 58, height: 58, borderRadius: 14, background: S.teal, color: S.linen, fontFamily: SF.ui, fontWeight: 600, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>−£</div>
    <div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 36, color: S.ink}}>{label} <span style={{color: S.danger}}>−£{amt.toLocaleString('en-GB')}</span></div>
      <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 24, color: S.ink3}}>{sub}</div></div>
  </div>;
};
export const V3: React.FC = () => {
  const {t} = useT();
  const v = cashAt(t);
  return <AbsoluteFill style={{background: '#000'}}>
    <AbsoluteFill style={{transform: `scale(${Punch(t)})`, transformOrigin: '50% 40%'}}><Face /></AbsoluteFill>
    <div style={{position: 'absolute', top: 120, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: 1 - ramp(t, T.returns - 0.3, 0.3)}}><HookPicture w={560} /></div>
    <div style={{position: 'absolute', top: 110, left: 70, opacity: ramp(t, T.returns - 0.2, 0.5), background: 'rgba(10,56,70,.88)', borderRadius: 18, padding: '14px 24px', boxShadow: shadowNight}}>
      <div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.onNight2}}>Cash in the bank · example</div>
      <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 64, color: t > T.sixth + 0.4 ? S.amberLit : S.linen, fontVariantNumeric: 'tabular-nums'}}>{gbp(v)}</div>
    </div>
    <Chip s={WAVES[0].s} label="Returns" sub="2–4 weeks later" amt={2500} rot={-3} x={360} y={150} />
    <Chip s={WAVES[1].s} label="Ad card" sub="next month’s statement" amt={4700} rot={2.5} x={300} y={300} />
    <Chip s={WAVES[2].s} label="VAT" sub="1/6 of every UK sale" amt={3067} rot={-2} x={390} y={450} />
    <div style={{position: 'absolute', top: 1420, left: 0, width: 1080, opacity: 1 - ramp(t, T.returns - 0.3, 0.3), display: 'flex', justifyContent: 'center'}}><HookText size={80} align="center" /></div>
    <Cap y={1460} size={64} />
    <Glow s={T.never} />
  </AbsoluteFill>;
};

// ================= STYLE 4: Cash line split =================
export const V4: React.FC = () => {
  const {t} = useT();
  return <AbsoluteFill style={{background: S.night3}}>
    <AbsoluteFill style={{top: 860}}><Face style={{position: 'absolute', top: -400}} /></AbsoluteFill>
    <AbsoluteFill style={{height: 1080, background: nightBg, WebkitMaskImage: 'linear-gradient(#000 85%, transparent)'}} />
    <div style={{position: 'absolute', top: 150, left: 80, width: 920}}>
      <div style={{opacity: 1 - ramp(t, T.returns - 0.4, 0.4), position: 'absolute'}}><HookText size={98} /><div style={{marginTop: 40}}><HookPicture w={520} /></div></div>
      <div style={{opacity: ramp(t, T.returns - 0.3, 0.5)}}>
        <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 64, color: S.linen, letterSpacing: -1.5, lineHeight: 1.05}}>Your bank after Black Friday</div>
        <div style={{fontFamily: SF.display, fontWeight: 500, fontSize: 64, color: S.onNight2, letterSpacing: -1.5, lineHeight: 1.05}}>Dec → Feb</div>
        <div style={{marginTop: 140}}><CashLine w={900} h={420} onNight /></div>
      </div>
    </div>
    <Cap y={925} />
    <Glow s={T.never} />
  </AbsoluteFill>;
};

// ================= STYLE 5: Audit page (paper) =================
export const V5: React.FC = () => {
  const {t} = useT();
  const p = ramp(t, T.returns - 0.4, 0.8);
  const rows = WAVES;
  return <AbsoluteFill style={{background: S.paper}}>
    <AbsoluteFill style={{top: 900}}><Face style={{position: 'absolute', top: -380}} /></AbsoluteFill>
    <AbsoluteFill style={{height: 1100, background: `linear-gradient(${S.paper} 86%, rgba(250,248,244,0))`}} />
    <div style={{position: 'absolute', top: 150, left: 80, width: 920, opacity: 1 - p}}><HookText size={98} onLight /><div style={{marginTop: 40}}><HookPicture w={520} /></div></div>
    <div style={{position: 'absolute', top: 140, left: 110, width: 860, opacity: p, transform: `translateY(${(1 - p) * 80}px) rotate(${-2 + p * 1}deg)`, background: '#fff', borderRadius: 18, boxShadow: shadow, padding: '34px 40px'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.ink3}}><span style={{color: S.teal}}>Monday Numbers</span><span>Cash Leak Audit · sample store</span></div>
      <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 52, color: S.ink, margin: '18px 0 8px', letterSpacing: -1}}>Where Black Friday cash goes</div>
      {rows.map((r, i) => { const q = ramp(t, r.s, 0.5); const hl = interpolate(ramp(t, r.s, 1.6), [0, 0.2, 1], [0, 1, 0.25]);
        return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '20px 16px', borderTop: `2px solid ${S.mist}`, background: `rgba(229,154,67,${0.22 * hl})`, borderRadius: 10, opacity: 0.25 + 0.75 * q}}>
          <div><div style={{fontFamily: SF.ui, fontWeight: 600, fontSize: 22, color: S.amber}}>{String(i + 1).padStart(2, '0')}</div><div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 40, color: S.ink}}>{r.label}</div><div style={{fontFamily: SF.body, fontSize: 24, color: S.ink3}}>{r.sub}</div></div>
          <div style={{fontFamily: SF.display, fontWeight: 600, fontSize: 44, color: S.danger}}>−£{r.amt.toLocaleString('en-GB')}</div></div>; })}
      <div style={{fontFamily: SF.ui, fontWeight: 500, fontSize: 20, color: S.ink3, marginTop: 14}}>Sample, fictional store · Example numbers</div>
    </div>
    <div style={{position: 'absolute', top: 120, right: 60, opacity: ramp(t, T.sixth, 0.5), background: S.teal, color: S.linen, borderRadius: 16, padding: '12px 22px', fontFamily: SF.ui, fontWeight: 600, fontSize: 24, boxShadow: shadowNight, transform: 'rotate(4deg)'}}>Leaks found <span style={{fontFamily: SF.display, fontSize: 40, display: 'block'}}>3</span></div>
    <Cap y={965} style="light" />
    <Glow s={T.never} />
  </AbsoluteFill>;
};
