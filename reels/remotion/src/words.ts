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
export const WORDS: W[] = [...raw.map(([s, e, t]) => ({s, e, t: t === 'we' && s > 15 && s < 17 ? "you'll" : t})), ...extra].sort((x, y) => x.s - y.s);
export const DUR = (data as any).dur as number;
export const KEY = new Set(['money', 'leaves', 'returns', 'four', 'card', 'statement', 'vat', 'sixth', 'never', 'yours', 'restock', 'tonight', 'sheet']);
export const clean = (t: string) => t.replace(/[.,!?]/g, '');
export const at = (word: string, n = 1) => {
  let k = 0; for (const w of WORDS) { if (clean(w.t).toLowerCase() === word.toLowerCase() && ++k === n) return w.s; }
  return 0;
};
// chunks of 1-2 words, break on punctuation
export type Chunk = {s: number; e: number; words: W[]; br?: number};
// hand-set caption phrases (word counts, in order) - break by meaning, never mid-phrase
const PHRASES = [2, 3, 4, 1, 7, 3, 4, 5, 1, 6, 2, 4, 2, 5, 3, 4, 2, 4, 4, 2, 4, 6, 3];
const BREAKS = [-1, -1, -1, -1, 2, -1, -1, 3, -1, 2, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1];
export const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = []; let k = 0;
  const total = PHRASES.reduce((x, y) => x + y, 0);
  const sizes = total === WORDS.length ? PHRASES : WORDS.map(() => 1);
  sizes.forEach((n, j) => { const ws = WORDS.slice(k, k + n); k += n; if (ws.length) out.push({s: ws[0].s, e: 0, words: ws, br: sizes === PHRASES ? BREAKS[j] : -1}); });
  out.forEach((c, i) => (c.e = i < out.length - 1 ? out[i + 1].s : c.words[c.words.length - 1].e + 0.4));
  return out;
})();
