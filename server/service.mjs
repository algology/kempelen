/* The Kempelen service: hands out tests, marks them and confirms passes.
   It uses only web-standard parts, so the same file can run in Node and on Cloudflare Workers. */
import {make, SECONDS} from './challenge.mjs';
import {TRIES} from './store.mjs';
import {startPage, testPage, againPage, resultPage, errorPage} from './pages.mjs';

export const GRACE = 2e3, PASS_LIFE = 5 * 60e3;

const bytes = s => new TextEncoder().encode(s);
const pack = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

/* One home or phone often has a whole block of IPv6 addresses, so a block counts as one visitor. */
export function network(ip) {
  const old = ip.match(/^::ffff:([\d.]+)$/i);
  if (old || !ip.includes(':')) return old ? old[1] : ip;
  const [head, tail] = ip.split('::').map(s => s.split(':').filter(Boolean));
  const groups = tail ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail] : head;
  return groups.slice(0, 4).map(g => parseInt(g, 16).toString(16)).join(':') + '::/64';
}

/* key: a long random secret. sites: {siteKey: {hosts: [hostname]}}. store: see store.mjs, where each call may be a promise.
   half: 'a' or 'b' to use only that half of the wording.
   visitor(request, ip): says who is asking, for the limit on tries. emit(event): called at each step. */
export function createService({key, sites, store, half, visitor, emit = () => {}, now = Date.now}) {
  // Without a real key, anybody could make their own passes.
  if (typeof key !== 'string' || key.length < 32) throw new Error('The service needs a key of at least 32 characters.');
  const signer = crypto.subtle.importKey('raw', bytes(key), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const sign = async text => crypto.subtle.sign('HMAC', await signer, bytes(text));
  const sealer = sign('seal').then(k => crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt']));
  const secretFor = async site => 'secret_' + pack(await sign('site:' + site));
  // Addresses are hashed with a salt that changes each day.
  visitor ??= async (request, ip) => pack(await sign(`visitor:${Math.floor(now() / 864e5)}:${network(ip)}`)).slice(0, 22);

  // The kind is sealed in too, so a test can never be handed back as a pass.
  async function seal(kind, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: bytes(kind)}, await sealer, bytes(JSON.stringify(data)));
    return pack(iv) + pack(body);
  }
  async function open(kind, text) {
    try {
      const iv = unpack(text.slice(0, 16)), body = unpack(text.slice(16));
      return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv, additionalData: bytes(kind)}, await sealer, body)));
    } catch { return null; }
  }

  const refuse = (status, error, message, more) => ({status, error, message, ...more});
  const site = name => Object.hasOwn(sites, name ?? '') ? sites[name] : null;
  // Browsers say which site a request comes from. Plain web requests from agents do not, and are welcome.
  const foreign = (request, hosts) => {
    const origin = request.headers.get('origin');
    if (!origin) return false;
    try { return !hosts.includes(new URL(origin).hostname); } catch { return true; }
  };

  /* Showing a report uses up a try. Each pass gives that try back and adds one more, so agents that share
     an address do not lock each other out, while somebody who only guesses stays at the limit. */
  async function issue(name, request, ip) {
    if (!site(name)) return refuse(404, 'unknown-site', 'This site key is not known.');
    const who = await visitor(request, ip), t = now(), v = await store.take(who, t);
    if (!v.ok) {
      emit({state: 'locked', visitor: who, request});
      const minutes = Math.ceil((v.until - t) / 60e3);
      return refuse(429, 'no-tries-left', `No tries left. Try again in ${minutes} min.`, {minutes});
    }
    const c = make(crypto.getRandomValues(new Uint32Array(1))[0], half), id = crypto.randomUUID();
    const note = await seal('test', {id, site: name, answer: c.answer, at: t, who});
    emit({state: 'open', id, visitor: who, request, report: c.text, answer: c.answer});
    return {note, question: c.question, report: c.text, words: c.words, things: c.things, seconds: SECONDS, triesLeft: v.left};
  }

  /* answer: three whole numbers from 1 to 9, or an empty list to give up. */
  async function mark(note, answer, request) {
    const test = typeof note === 'string' ? await open('test', note) : null, t = now();
    if (!test) return refuse(400, 'invalid-test', 'This test is not valid.');
    const {hosts} = sites[test.site];
    if (request.headers.get('origin') && foreign(request, [...hosts, new URL(request.url).hostname])) return refuse(403, 'wrong-site', 'This test belongs to another site.');
    const gaveUp = Array.isArray(answer) && !answer.length;
    // A slip in the format does not use up the test.
    if (!gaveUp && !(Array.isArray(answer) && answer.length === test.answer.length && answer.every(n => Number.isInteger(n) && n > 0 && n < 10)))
      return refuse(400, 'invalid-answer', `Send ${test.answer.length} whole numbers from 1 to 9, in order.`);
    const deadline = test.at + SECONDS * 1e3 + GRACE;
    const late = gaveUp || t > deadline, passed = !late && answer.join() === test.answer.join();
    // The store forgets used tests after a while, so a very old one is refused without asking it.
    const triesLeft = t > deadline + 60e3 ? null : await store.finish(test.id, deadline + 60e3, test.who, passed, t);
    if (triesLeft === null) return refuse(409, 'already-used', 'This test has already been used.');
    emit({state: passed ? 'ok' : 'failed', id: test.id, visitor: test.who, request, seconds: (t - test.at) / 1e3, late, given: answer, answer: test.answer});
    if (!passed) return {passed, reason: late ? 'late' : 'wrong', given: answer, answer: test.answer, triesLeft};
    return {passed, pass: await seal('pass', {id: crypto.randomUUID(), site: test.site, hostname: hosts[0], at: t}), seconds: PASS_LIFE / 1e3};
  }

  /* The one call that a site's own server makes. */
  async function siteverify({secret, response} = {}) {
    const no = code => ({success: false, 'error-codes': [code]});
    if (!secret) return no('missing-input-secret');
    if (!response) return no('missing-input-response');
    const pass = await open('pass', String(response));
    if (!pass) return no('invalid-input-response');
    // Comparing signatures of the two values hides how much of a wrong secret was right.
    if (pack(await sign('compare:' + secret)) !== pack(await sign('compare:' + await secretFor(pass.site)))) return no('invalid-input-secret');
    const t = now();
    if (t - pass.at > PASS_LIFE || !await store.claim(pass.id, pass.at + PASS_LIFE)) return no('timeout-or-duplicate');
    return {success: true, hostname: pass.hostname, solved_at: new Date(pass.at).toISOString(), 'error-codes': []};
  }

  const json = (data, status = data.status ?? 200) => new Response(JSON.stringify({...data, status: undefined}), {status, headers: {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*'}});
  const page = (html, status = 200, back = '') => new Response(html, {status, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY',
    'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'${back ? ' ' + new URL(back).origin : ''}`}});
  const read = async request => {
    try { return /json/.test(request.headers.get('content-type')) ? await request.json() ?? {} : Object.fromEntries(new URLSearchParams(await request.text())); }
    catch { return {}; }
  };

  /* The direct route is ordinary pages with no checkbox and no script. */
  async function direct(request, url, ip) {
    const form = request.method === 'POST' ? await read(request) : Object.fromEntries(url.searchParams);
    const name = form.site, known = site(name);
    if (!known) return page(errorPage('This site key is not known.'), 404);
    let back = '';
    if (form.return) {
      try { const u = new URL(form.return); if (/^https?:$/.test(u.protocol) && known.hosts.includes(u.hostname)) { u.hash = ''; back = u.href; } } catch {}
      // Sending a visitor to an address that the site did not register would let others misuse our links.
      if (!back) return page(errorPage('The return address does not belong to this site.'), 400);
    }
    const about = {site: name, back, host: known.hosts[0], base: url.origin, seconds: SECONDS, tries: TRIES};
    if (request.method === 'GET') return page(startPage(about), 200, back);
    if (url.pathname === '/start') {
      const test = await issue(name, request, ip);
      return test.error ? page(errorPage(test.message, back), test.status) : page(testPage({...about, ...test}), 200, back);
    }
    const result = await mark(form.note, (form.answer ?? '').match(/\d+/g)?.map(Number), request);
    if (result.error === 'invalid-answer') return page(againPage({...about, note: form.note}, result.message), 400, back);
    if (result.error) return page(errorPage(result.message, back), result.status);
    if (result.passed && back) return new Response(null, {status: 303, headers: {location: back + '#kempelen=' + result.pass, 'cache-control': 'no-store'}});
    return page(resultPage({...about, ...result}), 200, back);
  }

  async function handle(request, ip = '') {
    const url = new URL(request.url), route = request.method + ' ' + url.pathname;
    if (request.method === 'OPTIONS' && url.pathname.startsWith('/v1/')) return new Response(null, {status: 204, headers: {
      'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400'}});
    if (route === 'GET /v1/test') {
      const name = url.searchParams.get('site'), known = site(name);
      if (known && foreign(request, known.hosts)) return json(refuse(403, 'wrong-site', 'This site key belongs to another site.'));
      return json(await issue(name, request, ip));
    }
    if (route === 'POST /v1/answer') { const {note, answer} = await read(request); return json(await mark(note, answer, request)); }
    if (route === 'POST /v1/siteverify') return json(await siteverify(await read(request)));
    if (['GET /start', 'POST /start', 'POST /start/answer'].includes(route)) return direct(request, url, ip);
    return null;
  }
  return {handle, secretFor, siteverify};
}
