import data from '../public/words.json';
export type W = {s: number; e: number; t: string};
const raw = (data as any).words as [number, number, string][];
const segs = (data as any).segs as [number, number][];
// offsets of each segment in cut time (to restore words whisper missed)
const offs: number[] = []; let acc = 0;
for (const [a, b] of segs) { offs.push(acc); acc += b - a; }
const extra: W[] = [
  {s: offs[offs.length - 2] + 0.04, e: offs[offs.length - 2] + 0.3, t: 'Put'},
  {s: offs[offs.length - 1] + 0.04, e: offs[offs.length - 1] + 0.45, t: 'Comment'},
];
export const WORDS: W[] = [...raw.map(([s, e, t]) => ({s, e, t})), ...extra].sort((x, y) => x.s - y.s);
export const DUR = (data as any).dur as number;
export const KEY = new Set(['money', 'leaves', 'returns', 'four', 'card', 'statement', 'vat', 'sixth', 'never', 'yours', 'restock', 'tonight', 'sheet']);
export const clean = (t: string) => t.replace(/[.,!?]/g, '');
export const at = (word: string, n = 1) => {
  let k = 0; for (const w of WORDS) { if (clean(w.t).toLowerCase() === word.toLowerCase() && ++k === n) return w.s; }
  return 0;
};
// chunks of 1-2 words, break on punctuation
export type Chunk = {s: number; e: number; words: W[]};
export const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = []; let cur: W[] = [];
  WORDS.forEach((w, i) => {
    cur.push(w);
    const end = /[.,!?]$/.test(w.t) || cur.length >= 2;
    if (end || i === WORDS.length - 1) { out.push({s: cur[0].s, e: 0, words: cur}); cur = []; }
  });
  out.forEach((c, i) => (c.e = i < out.length - 1 ? out[i + 1].s : c.words[c.words.length - 1].e + 0.4));
  return out;
})();
