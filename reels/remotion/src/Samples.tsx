import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile, interpolate, spring, Sequence} from 'remotion';
import {C, F} from './brand';
import {useT, Grid, Counter, Calendar, Glow, Caption, usePunch, ExampleChip, cash, fmt} from './Common';
import {at, WORDS, clean} from './words';

const Face: React.FC<{scale?: number; style?: React.CSSProperties}> = ({scale = 1, style}) => (
  <OffthreadVideo src={staticFile('face.mp4')} style={{width: 1080 * scale, height: 1920 * scale, ...style}} />
);

const Rail: React.FC<{total: number; color: string; bg: string}> = ({total, color, bg}) => {
  const {t} = useT();
  return <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 12, background: bg}}>
    <div style={{width: `${Math.min(1, t / total) * 100}%`, height: '100%', background: color}} /></div>;
};

// ---------- A: Ledger Split ----------
const Headline: React.FC = () => {
  const {t, fps} = useT();
  const words = WORDS.filter((w) => w.s < at('Returns') - 0.05);
  const beats = [
    {s: at('Returns'), big: 'Returns', sub: 'arrive 2–4 weeks later'},
    {s: at('The', 1), big: 'The ad card', sub: 'hits next month’s statement'},
    {s: at('VAT', 1), big: 'VAT', sub: '1/6 of every UK sale'},
  ];
  const cur = [...beats].reverse().find((b) => t >= b.s - 0.05);
  if (!cur) {
    return <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 80, lineHeight: 1.05, color: C.ink, textAlign: 'center', padding: '0 70px', letterSpacing: -1.5}}>
      {words.map((w, i) => {
        const k = clean(w.t).toLowerCase();
        const vis = t >= w.s - 0.03;
        const isLeave = k === 'leaves';
        const st: React.CSSProperties = isLeave ? {fontFamily: F.serif, fontWeight: 400, fontStyle: 'italic', color: C.orange, fontSize: 104, letterSpacing: 0}
          : k === 'money' ? {color: C.teal} : {};
        return <span key={i} style={{opacity: vis ? 1 : 0.12, ...st}}>{clean(w.t)}{i === 2 || i === 4 ? <br /> : ' '}</span>;
      })}
    </div>;
  }
  const p = spring({frame: Math.round((t - cur.s) * fps), fps, config: {damping: 16, stiffness: 180}});
  return <div style={{textAlign: 'center', transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px)`, opacity: p}}>
    <div style={{fontFamily: F.serif, fontStyle: 'italic', fontSize: 120, color: C.orange, lineHeight: 1}}>{cur.big}</div>
    <div style={{fontFamily: F.head, fontWeight: 800, fontSize: 50, color: C.ink, marginTop: 6}}>{cur.sub}</div>
  </div>;
};

export const SampleA: React.FC = () => {
  const {t} = useT();
  const fx = 110, fy = 990, fw = 860, fh = 780, s = 0.8;
  return (
    <AbsoluteFill>
      <Grid />
      <Rail total={13} color={C.teal} bg="rgba(18,80,95,0.12)" />
      <div style={{position: 'absolute', top: 120, width: 1080, display: 'flex', justifyContent: 'center'}}><Headline /></div>
      <div style={{position: 'absolute', top: 420, width: 1080, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
        <Counter size={120} />
        <ExampleChip />
      </div>
      <div style={{position: 'absolute', top: 650, left: 90}}><Calendar w={900} /></div>
      <div style={{position: 'absolute', left: fx, top: fy, width: fw, height: fh, borderRadius: 36, overflow: 'hidden', boxShadow: '0 18px 40px rgba(31,42,48,0.25)', border: `3px solid ${C.ink}`}}>
        <Face scale={s} style={{position: 'absolute', left: (fw - 1080 * s) / 2, top: -345}} />
      </div>
      <Caption y={925} mode="pill" />
      <Glow atSec={at('never')} />
    </AbsoluteFill>
  );
};

// ---------- B: Robert-style ----------
export const SampleB: React.FC = () => {
  const z = usePunch();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: '50% 38%'}}><Face /></AbsoluteFill>
      <div style={{position: 'absolute', top: 90, left: 70, width: 940, borderRadius: 28, background: 'rgba(255,255,255,0.96)', padding: '22px 20px 0', boxShadow: '0 14px 34px rgba(0,0,0,0.35)'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 14px'}}>
          <Counter size={78} />
          <ExampleChip />
        </div>
        <div style={{transform: 'scale(0.92)', transformOrigin: 'top left', marginLeft: 20, height: 280}}><Calendar w={900} /></div>
      </div>
      <Caption y={1330} mode="robert" />
    </AbsoluteFill>
  );
};

// ---------- C: Insert cards ----------
const Card: React.FC<{kicker: string; big: string; sub: string; bg: string; bigSize?: number}> = ({kicker, big, sub, bg, bigSize = 190}) => {
  const {f, fps} = useT();
  const p = spring({frame: f, fps, config: {damping: 15, stiffness: 200}});
  return <AbsoluteFill style={{background: bg, transform: `scale(${interpolate(p, [0, 1], [1.08, 1])})`, opacity: Math.min(1, p * 3), padding: 90, justifyContent: 'center'}}>
    <div style={{position: 'absolute', top: 160, left: 90, fontFamily: F.mono, fontWeight: 700, fontSize: 34, color: 'rgba(255,255,255,0.85)', letterSpacing: 2}}>{kicker}</div>
    <div style={{fontFamily: F.head, fontWeight: 800, fontSize: bigSize, color: '#fff', lineHeight: 0.95, letterSpacing: -4}}>{big}</div>
    <div style={{fontFamily: F.serif, fontStyle: 'italic', fontSize: 92, color: '#fff', marginTop: 24, lineHeight: 1}}>{sub}</div>
    <div style={{position: 'absolute', bottom: 380, left: 90, fontFamily: F.body, fontWeight: 700, fontSize: 28, color: 'rgba(255,255,255,0.8)'}}>Example numbers</div>
  </AbsoluteFill>;
};
export const SampleC: React.FC = () => {
  const z = usePunch();
  const {fps} = useT();
  const fr = (s: number) => Math.round(s * fps);
  const cards = [
    {s: at('Returns'), d: 1.25, kicker: 'WAVE 01 / 04', big: 'Returns', sub: '2–4 weeks later', bg: C.orange},
    {s: at('The', 1), d: 1.0, kicker: 'WAVE 02 / 04', big: 'Ad card', sub: 'next month’s statement', bg: C.orange},
    {s: at('VAT', 1), d: 1.6, kicker: 'WAVE 03 / 04', big: '1/6', sub: 'of every UK sale was VAT', bg: C.teal, bigSize: 300},
  ];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: '50% 38%'}}><Face /></AbsoluteFill>
      <Caption y={1340} mode="bold" />
      {cards.map((c, i) => <Sequence key={i} from={fr(c.s - 0.05)} durationInFrames={fr(c.d)}><Card {...c} /></Sequence>)}
      <Glow atSec={at('never')} />
    </AbsoluteFill>
  );
};
