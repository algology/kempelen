import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../public/box.js', import.meta.url), 'utf8');
(0, eval)(source);

test('the press message', () => {
  const {judge} = globalThis.Kempelen;
  assert.equal(judge(94), 'Human input detected (94 ms press).');
  assert.equal(judge(10), 'Human input detected (10 ms press).');
  assert.equal(judge(9.9), 'Automated input detected. Good.');
  assert.equal(judge(null), 'Complete the challenge to continue.');
});

test('agents that read the page structure can see the widget', () => {
  assert.doesNotMatch(source, /attachShadow|createElement\('iframe'\)|<iframe/);
});

test('the box cannot write tests, know answers or make passes', () => {
  assert.doesNotMatch(source, /Correction:|Math\.random|THEMES|'demo-/);
  assert.equal(globalThis.Kempelen.make, undefined);
});
