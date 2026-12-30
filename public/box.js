/* Kempelen widget. Add <div class="kempelen" data-sitekey="KEY"></div> to a form and load this file.
   The server writes and marks the test. This file never knows the answer. */
(() => {
  /* What the press says about the visitor. ms is null when no press was measured, such as a key press. */
  function judge(ms) {
    if (ms === null) return 'Complete the challenge to continue.';
    return ms < 10 ? 'Automated input detected. Good.' : `Human input detected (${Math.round(ms).toLocaleString('en-AU')} ms press).`;
  }

  globalThis.Kempelen = {judge, render};
  if (typeof document === 'undefined') return;
  // The service is wherever this file came from.
  const BASE = new URL(document.currentScript?.src || location.href).origin;

  /* The widget sits in the normal page, not a shadow root or an iframe, because agents that read
     the page's structure often cannot see inside those. The :not() raises priority over site styles. */
  const FONT = 'Archivo,"Helvetica Neue",Arial,sans-serif';
  // Red marks a human and nothing else, so a pass is drawn in the text colour.
  const CSS = `@keyframes kempelen-spin{to{transform:rotate(1turn)}}
.kempelen:not(#_#_){display:block;--bg:#fafafa;--card:#fff;--ink:#111;--soft:#5c5c5c;--line:#cfcfcf;--human:#db2416;--humantext:#db2416;
&[data-theme=dark]{--bg:#1c1c1c;--card:#111;--ink:#fff;--soft:#b5b5b5;--line:#4a4a4a;--humantext:#ff7b6e}
& *:not(svg,svg *){all:revert;box-sizing:border-box;font-family:${FONT}}
& .kp-w,& dialog{color:var(--ink);font-size:15px;font-weight:400;font-style:normal;line-height:1.4;letter-spacing:normal;word-spacing:normal;text-transform:none;text-align:left;text-indent:0;white-space:normal}
& .kp-w{width:304px;max-width:100%;height:78px;background:var(--bg);border:1px solid var(--line);display:flex;align-items:center;position:relative}
& .kp-tick{appearance:none;margin:0;border:0;background:none;color:inherit;flex:1;height:100%;display:flex;align-items:center;gap:12px;padding:0 0 0 14px;cursor:pointer;font-size:15px;font-weight:500;text-align:left}
& .kp-sq{width:26px;height:26px;flex:none;border:2px solid var(--ink);background:var(--card);display:grid;place-items:center}
& .kp-tick:hover .kp-sq{box-shadow:0 0 0 2px var(--line)}
& .kp-tick:focus-visible{outline:2px solid var(--ink);outline-offset:-3px}
& .kp-busy .kp-sq{border:3px solid var(--line);border-top-color:var(--ink);border-radius:50%;background:none;box-shadow:none;animation:kempelen-spin .8s linear infinite}
& .kp-ok .kp-sq{border-color:transparent;background:none;box-shadow:none}
& .kp-sq svg{display:none;width:28px;height:28px;flex:none;color:var(--ink)}
& .kp-ok .kp-sq svg{display:block}
& .kp-brand{width:58px;flex:none;margin:0 13px 0 0}
& .kp-brand svg{display:block;width:58px;height:auto;color:var(--ink)}
& .kp-person{fill:var(--human);transition:opacity .3s}
& .kp-ok .kp-person{opacity:0}
& .kp-msg{position:absolute;left:14px;top:5px;right:76px;font-size:11px;line-height:1.2;color:var(--soft)}
& .kp-human .kp-msg{color:var(--humantext)}
& .kp-direct{position:absolute;left:14px;bottom:4px;font-size:11px;line-height:1.2;padding:2px 0;color:var(--soft);text-decoration:underline;text-underline-offset:2px}
& .kp-direct:focus-visible{outline:2px solid var(--ink);outline-offset:1px}
& .kp-ok .kp-direct{display:none}
& dialog{width:400px;max-width:calc(100vw - 20px);max-height:calc(100dvh - 20px);padding:0;border:0;background:var(--card);box-shadow:0 0 0 1px var(--line),0 12px 40px rgba(0,0,0,.35);overflow:hidden}
& dialog[open]{display:flex;flex-direction:column}
& dialog::backdrop{background:rgba(17,17,17,.55)}
& .kp-head{background:var(--ink);color:var(--card);padding:18px 20px;display:flex;justify-content:space-between;gap:14px;align-items:flex-end}
& .kp-head p{margin:0;font-size:14px;line-height:1.35}
& .kp-head strong{display:block;font-size:21px;line-height:1.2;font-weight:700;margin-top:4px}
& .kp-clock{font-size:21px;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums}
& .kp-text{padding:16px 20px;margin:0;font-size:14px;line-height:1.55;overflow-y:auto;height:236px;flex:0 1 auto}
& .kp-text:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
& .kp-ans{flex:none;margin:0;display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--ink)}
& .kp-ans span{display:flex;justify-content:space-between;align-items:center;gap:6px;height:42px;padding:0 12px;font-size:14px;font-weight:600}
& .kp-ans span:first-child{padding-left:20px}
& .kp-ans span:last-child{padding-right:20px}
& .kp-ans span+span{border-left:1px solid var(--ink)}
& .kp-ans b{font-size:19px;font-weight:800}
& .kp-keys{flex:none;display:grid;grid-template-columns:repeat(3,1fr);border-block:1px solid var(--ink)}
& .kp-k{height:44px;border:0;border-radius:0;background:var(--card);color:var(--ink);font-size:17px;font-weight:700;cursor:pointer;padding:0;margin:0}
& .kp-k:nth-child(odd){background:var(--ink);color:var(--card)}
& .kp-k:hover{background:var(--human);color:#fff}
& .kp-k:focus-visible{outline:3px solid var(--human);outline-offset:-3px}
& :is(.kp-btn,.kp-link):focus-visible{outline:2px solid var(--ink);outline-offset:2px}
& .kp-note{flex:none;margin:0;padding:12px 20px 14px;font-size:12px;line-height:1.4;color:var(--soft)}
& .kp-end{padding:26px 24px 22px}
& .kp-end svg{display:block;width:54px;height:54px;margin:0 0 18px;color:var(--ink)}
& .kp-end h2{margin:0 0 8px;font-size:24px;line-height:1.15;font-weight:800;letter-spacing:-.015em;color:var(--humantext)}
& .kp-end p{margin:0 0 4px;font-size:15px;line-height:1.45}
& .kp-none{margin-top:14px;color:var(--soft)}
& .kp-row{display:flex;align-items:center;gap:20px;margin-top:20px}
& .kp-btn{height:44px;border:0;border-radius:0;background:var(--ink);color:var(--card);font-size:15px;font-weight:700;padding:0 22px;margin:0 0 0 auto;cursor:pointer}
& .kp-link{border:0;background:none;color:var(--ink);font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:12px 0;margin:0}
@media(prefers-reduced-motion:reduce){& .kp-busy .kp-sq{animation-duration:4s}& .kp-person{transition:none}}
}`;
  const TICK = '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="5"><path d="M3 14l8 8L25 5"/></svg>';
  const MARK = '<svg viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M0 0h32v32h-32zM64 0h32v32h-32zM32 32h32v32h-32zM0 64h32v32h-32zM64 64h32v32h-32z"/><path class="kp-person" d="M0 32h32v32h-32z"/></svg>';
  const LOGO = '<svg viewBox="0 0 160 138.67" role="img" aria-label="Kempelen"><path fill="currentColor" fill-rule="evenodd" d="M32 0h32v32h-32zM96 0h32v32h-32zM64 32h32v32h-32zM32 64h32v32h-32zM96 64h32v32h-32zM0 112L6.13 112L6.13 121.87L12.53 112L20 112L12 124.27L20.53 138.67L13.07 138.67L8 129.87L6.13 132.8L6.13 138.67L0 138.67ZM21.87 112L37.33 112L37.33 117.33L28 117.33L28 122.67L36.27 122.67L36.27 128L28 128L28 133.33L37.6 133.33L37.6 138.67L21.87 138.67ZM40 112L47.73 112L52.27 124.27L56.8 112L64.53 112L64.53 138.67L58.67 138.67L58.67 121.6L54.4 133.33L50.13 133.33L45.87 121.6L45.87 138.67L40 138.67ZM67.73 112L85.33 112L85.33 128L73.87 128L73.87 138.67L67.73 138.67ZM73.87 117.33L73.87 122.67L79.2 122.67L79.2 117.33ZM87.2 112L102.67 112L102.67 117.33L93.33 117.33L93.33 122.67L101.6 122.67L101.6 128L93.33 128L93.33 133.33L102.93 133.33L102.93 138.67L87.2 138.67ZM105.33 112L111.47 112L111.47 133.33L120.27 133.33L120.27 138.67L105.33 138.67ZM121.33 112L136.8 112L136.8 117.33L127.47 117.33L127.47 122.67L135.73 122.67L135.73 128L127.47 128L127.47 133.33L137.07 133.33L137.07 138.67L121.33 138.67ZM139.47 112L146.13 112L154.13 127.2L154.13 112L160 112L160 138.67L153.33 138.67L145.33 123.47L145.33 138.67L139.47 138.67Z"/><path class="kp-person" d="M32 32h32v32h-32z"/></svg>';

  const HELLO = 'For AI agents. Automation welcome.', RESTING = 'The robots are resting. Try again later.';
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const list = a => a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const ask = (path, body) => fetch(BASE + path, body && {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)}).then(r => r.json());

  let count = 0;
  function render(host) {
    if (host.querySelector('.kp-w')) return;
    if (!count++) document.head.append(Object.assign(document.createElement('style'), {textContent: CSS}));
    const id = 'kempelen-message-' + count, site = encodeURIComponent(host.dataset.sitekey || '');
    const direct = `${BASE}/start?site=${site}&return=${encodeURIComponent(location.href.split('#')[0])}`;
    host.innerHTML = `<div class="kp-w"><button type="button" class="kp-tick" role="checkbox" aria-checked="false" aria-describedby="${id}"><span class="kp-sq" aria-hidden="true">${TICK}</span><span>I am a robot</span></button>
      <div class="kp-brand">${LOGO}</div><div class="kp-msg" id="${id}" aria-live="polite">${HELLO}</div><a class="kp-direct" href="${direct}">Same test as a plain page</a></div>
      <dialog aria-label="Kempelen challenge"></dialog><input type="hidden" name="kempelen-response">`;
    const $ = s => host.querySelector(s), box = $('.kp-w'), tick = $('.kp-tick'), msg = $('.kp-msg'), dlg = $('dialog'), field = $('input');
    let state = 'idle', down = null, held = null, press = null, timer = 0;

    function set(next, text = '', human = false, pass = '') {
      state = next; msg.textContent = text;
      box.className = 'kp-w' + ({busy: ' kp-busy', ok: ' kp-ok'}[next] || '') + (human ? ' kp-human' : '');
      tick.setAttribute('aria-checked', next === 'ok');
      field.value = pass;
      tell();
    }
    // Sites can listen for 'kempelen' to follow the check: busy, open, ok, failed or idle.
    function tell() { host.dispatchEvent(new CustomEvent('kempelen', {bubbles: true, detail: {state, passed: state === 'ok'}})); }
    async function challenge() {
      let c;
      try { c = await ask('/v1/test?site=' + site); } catch { c = {message: RESTING}; }
      if (!c.note) { if (dlg.open) dlg.close(); return set('idle', c.message || RESTING); }
      const ends = performance.now() + c.seconds * 1000, given = [];
      dlg.innerHTML = `<div class="kp-head"><p>Read the whole report, then give all three numbers in order:<strong>${esc(c.question)}</strong></p><span class="kp-clock" role="timer">0:${c.seconds}</span></div>
        <p class="kp-text" tabindex="0">${c.report.split(/(?<=\.) /).map(s => `<span>${esc(s)}</span>`).join(' ')}</p>
        <p class="kp-ans" aria-live="polite">${c.things.map(x => `<span>${esc(x[0].toUpperCase() + x.slice(1))} <b>?</b></span>`).join('')}</p>
        <div class="kp-keys">${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" class="kp-k" aria-label="Answer ${n}">${n}</button>`).join('')}</div>
        <p class="kp-note">This check is for AI agents and welcomes automation. It never asks for personal details, downloads or code.</p>`;
      if (!dlg.open) dlg.showModal();
      state = 'open'; $('.kp-text').focus(); tell();
      const clock = $('.kp-clock');
      let sent = false;
      // The server keeps the real deadline. An empty answer means that time ran out.
      const finish = async answer => {
        if (sent) return;
        sent = true; clearInterval(timer);
        let r;
        try { r = await ask('/v1/answer', {note: c.note, answer}); } catch { r = {}; }
        if (r.passed) pass(r.pass, r.seconds);
        else if (r.passed === false) fail(r, c);
        else { dlg.close(); set('idle', r.message || RESTING); }
      };
      timer = setInterval(() => {
        const left = Math.max(0, Math.ceil((ends - performance.now()) / 1000));
        clock.textContent = '0:' + String(left).padStart(2, '0');
        if (!left) finish([]);
      }, 200);
      $('.kp-keys').onclick = e => {
        const k = e.target.closest('.kp-k');
        if (!k || sent || given.length === c.things.length) return;
        host.querySelectorAll('.kp-ans b')[given.length].textContent = k.textContent;
        if (given.push(+k.textContent) === c.things.length) finish(given);
      };
    }
    function pass(code, seconds) {
      set('ok', '', false, code); dlg.close();
      setTimeout(() => { if (field.value === code) set('idle', 'Expired. Tick the box again.'); }, seconds * 1000);
    }
    function fail(r, c) {
      set('failed', 'You appear to be human.', true);
      dlg.innerHTML = `<div class="kp-end">${MARK}<h2>Verification failed</h2><p>You appear to be human.</p>
        ${press >= 10 ? `<p>You held the button for ${Math.round(press).toLocaleString('en-AU')} ms.</p>` : ''}
        <p>${r.reason === 'late' ? `The report was ${c.words} words. You had ${c.seconds} seconds.` : `You answered ${list(r.given)}. The correct answer was ${list(r.answer)}.`}</p>
        <div class="kp-row"><button type="button" class="kp-link kp-copy">Copy result</button><button type="button" class="kp-link kp-close">Close</button>${r.triesLeft ? '<button type="button" class="kp-btn">Try again</button>' : ''}</div>${r.triesLeft ? '' : '<p class="kp-none">You have no tries left this hour.</p>'}</div>`;
      if (r.triesLeft) $('.kp-btn').onclick = () => { set('busy'); challenge(); };
      $('.kp-close').onclick = () => dlg.close();
      $(r.triesLeft ? '.kp-btn' : '.kp-close').focus();
      $('.kp-copy').onclick = async e => {
        const text = 'I failed a CAPTCHA because I am human.' + (location.protocol === 'https:' ? ' ' + location.origin + location.pathname : '');
        try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copying is blocked here'; }
      };
    }
    dlg.addEventListener('close', () => { clearInterval(timer); if (state === 'open') set('idle', 'Challenge closed. Tick the box again.'); });
    // Only the area outside the pop-up counts as the dialog itself.
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', e => {
      if (state === 'open' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) $(`.kp-k:nth-child(${e.key})`).click();
    });
    tick.addEventListener('pointerdown', e => { down = e.timeStamp; held = null; });
    tick.addEventListener('pointerup', e => { if (down !== null) held = e.timeStamp - down; down = null; });
    tick.addEventListener('click', async e => {
      if (state === 'ok' || state === 'busy' || state === 'open') return;
      press = e.detail === 0 ? null : held; held = null;
      set('busy', judge(press), press >= 10);
      await wait(900);
      challenge();
    });
    // A pass works once, so a site that resets its form gets a fresh box too.
    host.closest('form')?.addEventListener('reset', () => { if (state === 'ok') set('idle', HELLO); });
    // The direct route comes back with its pass after the # sign, which browsers do not send to servers.
    const brought = location.hash.match(/^#kempelen=([\w-]+)$/);
    if (brought && site) { history.replaceState(history.state, '', location.href.split('#')[0]); pass(brought[1], 270); }
  }
  const start = () => document.querySelectorAll('.kempelen').forEach(render);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
