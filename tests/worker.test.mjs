/* Runs the Cloudflare version in Node. Small stand-ins take the place of Cloudflare's own parts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
import {solve} from './solve.mjs';
import {WORDING} from '../server/wording.mjs';
import {TRIES} from '../server/store.mjs';

registerHooks({
  resolve: (name, context, next) => name === 'cloudflare:workers' ? {url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true} : next(name, context),
});
const {default: worker, Counts} = await import('../server/worker.mjs');
const settings = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));

function setup(t) {
  const lines = [], db = new DatabaseSync(':memory:');
  t.mock.method(console, 'log', line => lines.push(line)); t.mock.method(console, 'error', () => {});
  let alarm = null;
  const ctx = {storage: {sql: {exec: (sql, ...v) => { const rows = db.prepare(sql).all(...v); return {toArray: () => rows}; }}, getAlarm: async () => alarm, setAlarm: async at => { alarm = at; }}};
  const counts = new Counts(ctx, {}), env = {...settings.vars, KEMPELEN_KEY: 'k'.repeat(64), COUNTS: {getByName: name => { assert.equal(name, 'all'); return counts; }}};
  const call = (path, body, ip = '1.1.1.1', e = env) => worker.fetch(new Request('https://kempelen.example' + path, {headers: {'cf-connecting-ip': ip, 'content-type': 'application/json'}, ...body && {method: 'POST', body: JSON.stringify(body)}}), e);
  const json = async (...a) => { const r = await call(...a); return {status: r.status, ...await r.json()}; };
  return {call, json, env, lines, db, counts, alarm: () => alarm};
}

test('an agent can register on the public version, once for each pass', async t => {
  const s = setup(t), c = await s.json('/v1/test?site=demo');
  const {pass} = await s.json('/v1/answer', {note: c.note, answer: solve({text: c.report, question: c.question})});
  assert.deepEqual(await s.json('/register', {'kempelen-response': pass}), {status: 200, registered: true, message: 'Registered. Welcome, robot.'});
  assert.equal((await s.json('/register', {'kempelen-response': pass})).status, 403);
  assert.equal((await s.json('/register', {agent: 'x'})).message, 'Please confirm that you are a robot.');
  assert.deepEqual(s.lines.map(l => l.state), ['open', 'ok', 'registered', 'refused', 'refused']);
  assert.doesNotMatch(JSON.stringify(s.lines), /1\.1\.1\.1|visitor|answer|report/);
  assert.match(await (await s.call('/start?site=demo')).text(), /Get a pass for kempelen\.example/);
  assert.equal((await s.call('/nothing')).status, 404);
});

test('tries are counted for each visitor, and everything kept is deleted later', async t => {
  const s = setup(t);
  for (const status of [...Array(TRIES).fill(200), 429]) assert.equal((await s.call('/v1/test?site=demo')).status, status);
  assert.equal((await s.call('/v1/test?site=demo', undefined, '2.2.2.2')).status, 200);
  assert.ok(s.alarm() > Date.now() + 59 * 60e3);
  const rows = () => s.db.prepare('SELECT * FROM visits').all();
  assert.equal(rows().length, 2);
  assert.doesNotMatch(JSON.stringify(rows()), /1\.1\.1\.1|2\.2\.2\.2/);
  // Cloudflare calls alarm() at the time that was set. Two calls cover visitors who came after the first was set.
  const first = Date.now();
  let time; t.mock.method(Date, 'now', () => time);
  for (let i = 0; i < 2; i++) { time = s.alarm(); await s.counts.alarm(); }
  assert.equal(rows().length, 0);
  assert.ok(time - first <= 2 * 60 * 60e3 + 1000, 'all gone within about two hours');
});

test('without its key or its database, the public version gives no passes', async t => {
  const s = setup(t), broken = {...s.env, COUNTS: {getByName: () => ({take: async () => { throw new Error('limit'); }})}};
  for (const env of [{...s.env, KEMPELEN_KEY: undefined}, broken]) assert.deepEqual(await s.json('/v1/test?site=demo', undefined, '1.1.1.1', env), {status: 503, error: 'unavailable', message: 'The robots are resting. Try again later.'});
});

test('the settings publish only the public folder and hold no key', () => {
  assert.equal(settings.assets.directory, './public/');
  const files = readdirSync(new URL('../public/', import.meta.url), {recursive: true}).filter(f => /\./.test(f));
  for (const f of files) {
    assert.match(f, /^(index\.html|box\.js|robots\.txt|sitemap\.xml|brand[\\/]([\w-]+\.(html|svg)|(favicon|share)\.png))$/);
    const text = readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
    assert.ok(!WORDING.some(l => text.includes(l.text)), f);
  }
  assert.deepEqual(settings.secrets.required, ['KEMPELEN_KEY']);
  assert.deepEqual(Object.keys(settings.vars), ['WORDING_HALF']);
  assert.equal(settings.observability.logs.invocation_logs, false);
});
