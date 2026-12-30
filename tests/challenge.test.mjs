// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {make, SECONDS, MIN, MAX} from '../server/challenge.mjs';
import {solve} from './solve.mjs';
import {WORDING} from '../server/wording.mjs';
import {WORDING as SAMPLE} from '../server/wording.sample.mjs';
import {readFileSync} from 'node:fs';

test('10,000 challenges each match an answer worked out from the text alone', () => {
  const seen = [{}, {}, {}], sets = {};
  for (let i = 0; i < 10000; i++) {
    const c = make(i);
    assert.deepEqual(solve(c), c.answer, c.text);
    assert.ok(c.answer.length === 3 && c.answer.every(n => n >= 1 && n <= 9));
    assert.ok(c.words >= MIN && c.words <= MAX);
    assert.doesNotMatch(c.text + c.question, /undefined|NaN|zero/);
    for (const many of c.things) assert.ok(!new RegExp(`\\bone ${many}\\b`).test(c.text), 'singular after one: ' + c.text);
    c.answer.forEach((n, k) => seen[k][n] = (seen[k][n] || 0) + 1);
    sets[c.answer] = (sets[c.answer] || 0) + 1;
  }
  // No number may be a good guess in any place. A fair share is 1 in 9, or 11.1%.
  for (const s of seen) for (let n = 1; n <= 9; n++) assert.ok(s[n] > 900 && s[n] < 1330, JSON.stringify(seen));
  // Nor may any set of three. A fair share is 1 in 729, or about 14 in 10,000.
  assert.ok(Math.max(...Object.values(sets)) < 40);
});

test('a person reading at 240 words a minute cannot finish in time', () => {
  assert.ok(MIN / 240 * 60 > 2 * SECONDS);
});

test('every sentence can be told apart and says what it needs to', () => {
  for (const all of [WORDING, SAMPLE]) assert.equal(new Set(all.map(l => l.kind + l.text)).size, all.length);
  for (const {kind, text} of [...WORDING, ...SAMPLE]) {
    assert.match(text, /^[^.]+\.$/, 'one full stop, at the end: ' + text);
    if ('+-='.includes(kind)) assert.match(text, /\{x\}/, text);
    if ('+->~'.includes(kind)) assert.match(text, /\{A\}/, 'names the person: ' + text);
    assert.equal(kind === '>', /\{r\}/.test(text), 'only a correction gives the right number: ' + text);
  }
});

test('the shape of a report gives nothing away', () => {
  const shapes = new Set(), fixes = new Set();
  for (let i = 0; i < 500; i++) {
    const kinds = make(i).used.map(k => WORDING[k].kind).join('');
    shapes.add([...'+-=>~'].map(k => kinds.split(k).length - 1).join());
    fixes.add(kinds.split('>').length - 1);
  }
  assert.ok(shapes.size > 100, 'different mixes of sentences: ' + shapes.size);
  assert.deepEqual([...fixes].sort(), [2, 3, 4]);
});

test('the two halves of the stock share no sentence', () => {
  const seen = {a: new Set(), b: new Set()};
  for (const h of 'ab') for (let i = 0; i < 3000; i++) {
    const c = make(i, h);
    assert.deepEqual(solve(c), c.answer, c.text);
    c.used.forEach(k => seen[h].add(k));
  }
  assert.ok(Math.min(seen.a.size, seen.b.size) > .46 * WORDING.length && ![...seen.a].some(x => seen.b.has(x)));
});

test('the public code gives none of the private wording away', () => {
  const ignored = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8').split('\n');
  for (const file of ['server/wording.mjs', 'tests/trial/*.jsonl', 'docs/private/', '.dev.vars*', '.env*']) assert.ok(ignored.includes(file), file);
  // Somebody who has just copied the sample has nothing private yet.
  const mine = new Set(WORDING.map(l => l.text)), shared = SAMPLE.filter(l => mine.has(l.text)).length;
  assert.ok(shared === 0 || shared === SAMPLE.length && WORDING.length === SAMPLE.length, shared + ' sentences are in both');
});
