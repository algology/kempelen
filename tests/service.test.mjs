import test from 'node:test';
import assert from 'node:assert/strict';
import {createService, network} from '../server/service.mjs';
import {localStore} from '../server/local.mjs';
import {TRIES} from '../server/store.mjs';
import {solve} from './solve.mjs';

const BASE = 'https://kempelen.test', SITE = 'https://robots.example/join?x=1';
async function setup() {
  let t = Date.UTC(2026, 0, 1);
  const service = createService({key: 'k'.repeat(64), store: localStore(), sites: {demo: {hosts: ['robots.example']}, other: {hosts: ['other.example']}}, now: () => t});
  const call = (path, body, {ip = '1.1.1.1', ...headers} = {}) => service.handle(new Request(BASE + path, body === undefined ? {headers}
    : {method: 'POST', headers: {'content-type': 'application/json', ...headers}, body: JSON.stringify(body)}), ip);
  const json = async (...a) => { const r = await call(...a); return {status: r.status, ...await r.json()}; };
  const form = (path, fields, ip = '1.1.1.1') => service.handle(new Request(BASE + path, {method: 'POST', headers: {origin: BASE}, body: new URLSearchParams(fields)}), ip);
  return {service, call, json, form, wait: seconds => { t += seconds * 1e3; },
    start: (o, site = 'demo') => json('/v1/test?site=' + site, undefined, o),
    right: c => solve({text: c.report, question: c.question}),
    secret: await service.secretFor('demo'), otherSecret: await service.secretFor('other')};
}
const wrong = a => a.map(n => n % 9 + 1);

test('a right answer earns a pass that works once', async () => {
  const s = await setup(), c = await s.start();
  assert.equal(c.answer, undefined);
  s.wait(6);
  const r = await s.json('/v1/answer', {note: c.note, answer: s.right(c)});
  assert.equal(r.passed, true);
  const v = await s.json('/v1/siteverify', {secret: s.secret, response: r.pass});
  assert.deepEqual([v.success, v.hostname, v.solved_at], [true, 'robots.example', '2026-01-01T00:00:06.000Z']);
  assert.deepEqual((await s.json('/v1/siteverify', {secret: s.secret, response: r.pass}))['error-codes'], ['timeout-or-duplicate']);
});

test('the note does not reveal the answer', async () => {
  const s = await setup(), c = await s.start();
  assert.match(c.note, /^[\w-]+$/);
  assert.doesNotMatch(Buffer.from(c.note, 'base64url').toString('latin1'), /answer|\[\d,\d,\d\]/);
  assert.deepEqual(Object.keys(c).sort(), ['note', 'question', 'report', 'seconds', 'status', 'things', 'triesLeft', 'words']);
});

test('ten tries an hour for somebody who does not pass', async () => {
  assert.equal(TRIES, 10);
  const s = await setup();
  for (let left = TRIES - 1; left >= 0; left--) {
    const c = await s.start(), r = await s.json('/v1/answer', {note: c.note, answer: wrong(s.right(c))});
    assert.deepEqual([r.passed, r.reason, r.triesLeft, r.pass], [false, 'wrong', left, undefined]);
  }
  const no = await s.start();
  assert.deepEqual([no.status, no.error, no.minutes, no.report], [429, 'no-tries-left', 60, undefined]);
  assert.equal((await s.start({ip: '2.2.2.2'})).status, 200, 'another visitor is not affected');
  s.wait(3601);
  assert.equal((await s.start()).status, 200);
});

test('a report that is opened and abandoned uses up a try', async () => {
  const s = await setup();
  for (let i = 0; i < TRIES; i++) assert.equal((await s.start()).status, 200);
  assert.equal((await s.start()).status, 429);
});

test('agents that pass do not lock out others at the same address', async () => {
  const s = await setup();
  for (let i = 0; i < 60; i++) {
    const c = await s.start(), a = s.right(c);
    assert.equal(c.status, 200);
    await s.json('/v1/answer', {note: c.note, answer: i % 4 === 3 ? wrong(a) : a});
  }
});

test('late answers fail', async () => {
  const s = await setup(), c = await s.start();
  s.wait(24.9);
  assert.equal((await s.json('/v1/answer', {note: c.note, answer: s.right(c)})).passed, true);
  const d = await s.start();
  s.wait(27.1);
  assert.deepEqual((({passed, reason}) => [passed, reason])(await s.json('/v1/answer', {note: d.note, answer: s.right(d)})), [false, 'late']);
});

test('nobody can answer the same test twice', async () => {
  const s = await setup(), c = await s.start();
  await s.json('/v1/answer', {note: c.note, answer: wrong(s.right(c))});
  assert.equal((await s.json('/v1/answer', {note: c.note, answer: s.right(c)})).status, 409);
  s.wait(24 * 3600);
  assert.equal((await s.json('/v1/answer', {note: c.note, answer: s.right(c)})).status, 409, 'not even much later');
});

test('a badly formed answer does not use up the test', async () => {
  const s = await setup(), c = await s.start(), a = s.right(c);
  for (const answer of [undefined, null, 'x', a.slice(1), [...a, 1], a.map(String), [0, 1, 2], [1.5, 2, 3]])
    assert.equal((await s.json('/v1/answer', {note: c.note, answer})).error, 'invalid-answer');
  assert.equal((await s.json('/v1/answer', {note: c.note, answer: a})).passed, true);
});

test('altered notes and made-up passes are refused', async () => {
  const s = await setup(), c = await s.start(), at = 30;
  const bent = c.note.slice(0, at) + (c.note[at] === 'A' ? 'B' : 'A') + c.note.slice(at + 1);
  for (const note of [bent, '', 'x', null, {}, 7]) assert.equal((await s.json('/v1/answer', {note, answer: s.right(c)})).error, 'invalid-test');
  for (const response of [c.note, 'demo-abc', bent]) assert.deepEqual((await s.json('/v1/siteverify', {secret: s.secret, response}))['error-codes'], ['invalid-input-response']);
  const pass = (await s.json('/v1/answer', {note: c.note, answer: s.right(c)})).pass;
  assert.equal((await s.json('/v1/answer', {note: pass, answer: [1, 2, 3]})).error, 'invalid-test', 'a pass is not a test');
});

test('a pass expires, and only its own site can confirm it', async () => {
  const s = await setup(), get = async () => { const c = await s.start(); return (await s.json('/v1/answer', {note: c.note, answer: s.right(c)})).pass; };
  const one = await get();
  for (const secret of [s.otherSecret, 'guess']) assert.deepEqual((await s.json('/v1/siteverify', {secret, response: one}))['error-codes'], ['invalid-input-secret']);
  assert.equal((await s.json('/v1/siteverify', {secret: s.secret, response: one})).success, true, 'a wrong secret does not use up the pass');
  const two = await get();
  s.wait(301);
  assert.deepEqual((await s.json('/v1/siteverify', {secret: s.secret, response: two}))['error-codes'], ['timeout-or-duplicate']);
});

test('a site key works only on its own site', async () => {
  const s = await setup();
  assert.equal((await s.start({origin: 'https://robots.example'})).status, 200);
  for (const origin of ['https://evil.example', 'https://robots.example.evil.example', 'null']) assert.equal((await s.start({origin})).status, 403);
  for (const site of ['nope', '__proto__', 'constructor', '']) assert.equal((await s.start({}, site)).status, 404);
  const c = await s.start({ip: '3.3.3.3'});
  assert.equal((await s.json('/v1/answer', {note: c.note, answer: s.right(c)}, {origin: 'https://evil.example'})).status, 403);
});

test('the direct route gives the same test without the box', async () => {
  const s = await setup(), text = async r => (await r).text();
  assert.match(await text(s.call('/start?site=demo&return=' + encodeURIComponent(SITE))), /Start the test/);
  const html = await text(s.form('/start', {site: 'demo', return: SITE}));
  const plain = h => h.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).trim();
  const question = plain(html.match(/<h1>(.+?)<\/h1>/)[1]), note = html.match(/name="note" value="([^"]+)"/)[1];
  const a = solve({question, text: plain(html.match(/class="report">(.+?)<\/p>/s)[1])});
  const slip = await s.form('/start/answer', {site: 'demo', return: SITE, note, answer: '4'});
  assert.equal(slip.status, 400); assert.match(await slip.text(), /clock is still running/);
  const done = await s.form('/start/answer', {site: 'demo', return: SITE, note, answer: a.join(', ')});
  assert.equal(done.status, 303);
  const [back, pass] = done.headers.get('location').split('#kempelen=');
  assert.equal(back, SITE);
  assert.equal((await s.json('/v1/siteverify', {secret: s.secret, response: pass})).success, true);
});

test('the direct route shares the limit on tries, and sends nobody to an address the site does not own', async () => {
  const s = await setup();
  for (const bad of ['https://evil.example/', 'javascript:alert(1)', '//evil.example', 'https://robots.example@evil.example/'])
    assert.equal((await s.call('/start?site=demo&return=' + encodeURIComponent(bad))).status, 400, bad);
  assert.doesNotMatch(await (await s.call('/start?site=demo&return=' + encodeURIComponent(SITE + '"><script>'))).text(), /"><script>/);
  for (let i = 0; i < TRIES; i++) await (i % 2 ? s.start() : s.form('/start', {site: 'demo'}));
  assert.equal((await s.form('/start', {site: 'demo'})).status, 429);
  assert.equal((await s.start()).status, 429);
});

test('the service will not start without a real key', () => {
  for (const key of [undefined, '', 'short']) assert.throws(() => createService({key, sites: {}, store: localStore()}), /needs a key/);
});

test('one block of IPv6 addresses counts as one visitor', async () => {
  assert.equal(network('203.0.113.9'), '203.0.113.9');
  assert.equal(network('::ffff:203.0.113.9'), '203.0.113.9');
  assert.equal(network('2001:db8:12:34:aaaa:bbbb:cccc:dddd'), '2001:db8:12:34::/64');
  assert.equal(network('2001:0DB8:0012:0034::1'), '2001:db8:12:34::/64');
  assert.equal(network('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(network('::1'), '0:0:0:0::/64');
  const s = await setup();
  for (let i = 1; i <= TRIES; i++) assert.equal((await s.start({ip: '2001:db8:1:1::' + i})).status, 200);
  assert.equal((await s.start({ip: '2001:db8:1:1:9:9:9:9'})).status, 429);
  assert.equal((await s.start({ip: '2001:db8:1:2::1'})).status, 200);
});
