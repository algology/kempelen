import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {serve} from '../server/local.mjs';
import {solve} from './solve.mjs';

test('the demo site registers an agent once, and never without a pass', async t => {
  const log = join(await mkdtemp(join(tmpdir(), 'kempelen-')), 'log.jsonl');
  const {server, port} = await serve({port: 0, trial: true, log});
  t.after(() => server.close());
  const at = 'http://localhost:' + port, head = {'content-type': 'application/json', 'x-trial': 'who=tester&kind=agent&n=2'};
  const post = async (path, body) => (await fetch(at + path, {method: 'POST', headers: head, body: JSON.stringify(body)})).json();
  assert.equal((await post('/register', {agent: 'a'})).registered, false);
  assert.equal((await post('/register', {agent: 'a', 'kempelen-response': 'demo-123'})).registered, false);
  const c = await (await fetch(at + '/v1/test?site=demo', {headers: head})).json();
  const {pass} = await post('/v1/answer', {note: c.note, answer: solve({text: c.report, question: c.question})});
  assert.deepEqual(await post('/register', {agent: 'a', 'kempelen-response': pass}), {registered: true, message: 'Registered. Welcome, robot.'});
  assert.equal((await post('/register', {agent: 'a', 'kempelen-response': pass})).registered, false);
  const rows = (await readFile(log, 'utf8')).trim().split('\n').map(JSON.parse);
  assert.deepEqual(rows.map(r => r.state), ['refused', 'refused', 'open', 'ok', 'registered', 'refused']);
  assert.ok(rows.every(r => r.who === 'tester' && r.kind === 'agent' && r.visit === '2'));
});

test('only the public files are served', async t => {
  const {server, port} = await serve({port: 0});
  t.after(() => server.close());
  const status = async path => (await fetch(`http://localhost:${port}${path}`)).status;
  for (const path of ['/', '/index.html', '/box.js', '/brand/', '/brand/favicon.svg', '/brand/favicon.png', '/brand/share.png', '/robots.txt', '/sitemap.xml', '/tests/trial/trial.html', '/start?site=demo']) assert.equal(await status(path), 200, path);
  for (const path of ['/server/service.mjs', '/server/challenge.mjs', '/server/wording.mjs', '/wrangler.jsonc', '/nothing.html', '/public/index.html', '/tests/trial/results.jsonl', '/tests/trial/round-1.jsonl', '/docs/adr/0002-robot-checkbox.md', '/.claude/launch.json', '/brand/..%2fserver/service.mjs', '/%2e%2e/box.js'])
    assert.equal(await status(path), path === '/%2e%2e/box.js' ? 200 : 404, path);
});
