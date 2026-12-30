/* Runs the service and the demo site on this computer: node server/local.mjs [port] [--trial]
   With --trial, every step is added to tests/trial/results.jsonl. Only this computer can reach it. */
import {createServer} from 'node:http';
import {appendFile, readFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {createService} from './service.mjs';
import {createStore} from './store.mjs';
import {register, routeOf} from './demo.mjs';

const ROOT = new URL('../', import.meta.url);
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml'};
// Only public/ and the trial page can be opened. The server code and the trial log, which hold answers, cannot.
const fileFor = path => path === '/tests/trial/trial.html' ? new URL('.' + path, ROOT) : /^\/(brand\/)?[\w-]+\.(html|js|svg|png|txt|xml)$/.test(path) ? new URL('public' + path, ROOT) : null;
// The counts are kept in memory, so a restart clears them.
export const localStore = () => { const db = new DatabaseSync(':memory:'); return createStore((sql, ...values) => db.prepare(sql).all(...values)); };

/* In a trial, the tester's name comes from ?who=, &kind= and &n= in the page address, or from an X-Trial header with the same text. */
export function tester(request) {
  const seen = [request.url, request.headers.get('referer')];
  for (const s of [...seen]) try { seen.push(new URL(s).searchParams.get('return')); } catch {}
  for (const s of seen) try { const q = new URL(s).searchParams; if (q.get('who')) return q; } catch {}
  return new URLSearchParams(request.headers.get('x-trial') ?? '');
}

export async function serve({port = 4173, trial = false, half = 'a', log = new URL('tests/trial/results.jsonl', ROOT)} = {}) {
  const write = row => appendFile(log, JSON.stringify({...row, at: Date.now() / 1e3}) + '\n');
  const who = request => { const q = tester(request); return {who: q.get('who') ?? 'unknown', kind: q.get('kind') ?? 'human', visit: q.get('n') ?? '1'}; };
  // A new key at each start means that no secret is ever saved to disk.
  const service = createService({
    key: randomBytes(32).toString('hex'),
    sites: {demo: {hosts: ['localhost', '127.0.0.1']}},
    store: localStore(), half,
    ...trial && {
      visitor: async request => JSON.stringify(who(request)),
      emit: ({state, id, visitor, request, seconds = null, late, given, answer, report}) => write({...JSON.parse(visitor), test: id, state, seconds, late, given, answer, report,
        route: routeOf(request)}),
    },
  });
  const secret = await service.secretFor('demo');

  // The demo site asks the service over the network, as any other site would.
  const verify = response => fetch(`http://localhost:${server.address().port}/v1/siteverify`, {method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({secret, response})}).then(r => r.json());

  const server = createServer(async (req, res) => {
    try {
      const chunks = []; let size = 0;
      for await (const c of req) { if ((size += c.length) > 20000) return res.writeHead(413).end(); chunks.push(c); }
      const request = new Request(`http://${req.headers.host ?? 'localhost'}${req.url}`, {method: req.method, headers: req.headers, ...chunks.length && {body: Buffer.concat(chunks)}});
      const path = new URL(request.url).pathname.replace(/\/$/, '/index.html');
      let reply = await service.handle(request, req.socket.remoteAddress);
      if (!reply && req.method === 'POST' && path === '/register') {
        reply = await register(request, verify);
        if (trial) await write({...who(request), state: reply.ok ? 'registered' : 'refused'});
      }
      const file = !reply && req.method === 'GET' && fileFor(path), body = file && await readFile(file).catch(() => null);
      if (body) reply = new Response(body, {headers: {'content-type': TYPES[extname(path)], 'cache-control': 'no-store'}});
      reply ??= new Response('Not found', {status: 404});
      res.writeHead(reply.status, Object.fromEntries(reply.headers)).end(Buffer.from(await reply.arrayBuffer()));
    } catch (error) {
      console.error(error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
  await new Promise((ok, no) => server.once('error', no).listen(port, 'localhost', ok));
  return {server, service, secret, port: server.address().port};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {port} = await serve({port: +process.argv[2] || 4173, trial: process.argv.includes('--trial')});
  console.log(`Kempelen is running at http://localhost:${port}`);
}
