/* Solves a report from its words alone, without using the generator's own numbers.
   It works only because it has the private wording file. That is also why the file must stay private. */
import assert from 'node:assert/strict';
import {THEMES} from '../server/challenge.mjs';
import {WORDING} from '../server/wording.mjs';
const NUM = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9}, N = Object.keys(NUM).join('|');
const plain = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patterns = new Map();

// Turns every sentence of the wording file into a pattern for one theme.
function patternsFor(theme) {
  if (patterns.has(theme)) return patterns.get(theme);
  const [place, elsewhere, ...nouns] = theme, spot = s => s.replace(/^\w+ /, '');
  const fixed = {p: place, s: spot(place), e: elsewhere, f: spot(elsewhere)};
  const all = WORDING.map(({kind, text}) => {
    const seen = {};
    const body = text.split(/(\{[^}]+\})/).map(part => {
      const k = part.match(/^\{(.+)\}$/)?.[1];
      if (!k) return plain(part);
      if (fixed[k]) return plain(fixed[k]);
      if (k.includes('|')) return `(?:${k.split('|').map(plain).join('|')})`;
      const group = {A: '\\w+', B: '\\w+', x: `(?:${N}) (?:${nouns.flat().join('|')})`, list: '.+', d: N, r: N, w: N}[k];
      if (seen[k]) return `\\k<${k}>`;
      seen[k] = 1;
      return `(?<${k}>${group})`;
    }).join('');
    return {kind, re: new RegExp(`^${body}$`, 'i')};
  });
  patterns.set(theme, all);
  return all;
}

export function solve({text, question}) {
  const [, a, b, c, place] = question.match(/^How many (\w+), (\w+) and (\w+) are (.+) at the end\?$/);
  const theme = THEMES.find(t => t[2][1] === a), nouns = theme.slice(2);
  assert.deepEqual(nouns.map(n => n[1]), [a, b, c]); assert.equal(theme[0], place);
  const amount = s => { const [n, noun] = s.toLowerCase().split(' '); return {n: NUM[n], thing: nouns.findIndex(x => x.includes(noun))}; };
  const counts = [0, 0, 0], moves = {};
  for (const s of text.match(/[^.]+\./g).map(s => s.trim())) {
    const hits = patternsFor(theme).flatMap(({kind, re}) => { const m = s.match(re); return m ? [{kind, ...m.groups}] : []; });
    const kinds = new Set(hits.map(h => h.kind));
    assert.ok(kinds.size < 2, 'two readings: ' + s);
    const [h] = hits;
    if (!h) continue;
    if (h.kind === '^') for (const part of h.list.split(/, | and /)) { const {n, thing} = amount(part); counts[thing] = n; }
    if (h.kind === '+' || h.kind === '-') {
      assert.ok(!moves[h.A], 'one move per person');
      moves[h.A] = {...amount(h.x), sign: h.kind === '+' ? 1 : -1};
    }
    if (h.kind === '>') {
      assert.ok(moves[h.A], 'a correction follows the move it corrects');
      if (h.d) assert.equal(NUM[h.d], moves[h.A].n, s);
      moves[h.A].n = NUM[h.r]; moves[h.A].fixed = true;
    }
    // A false correction may be about somebody who changed nothing, but never about a number that was corrected.
    if (h.kind === '~' && moves[h.A]) { assert.ok(!moves[h.A].fixed, s); if (h.d) assert.equal(NUM[h.d], moves[h.A].n, s); if (h.w) assert.notEqual(NUM[h.w], moves[h.A].n, s); }
  }
  for (const m of Object.values(moves)) counts[m.thing] += m.sign * m.n;
  return counts;
}
