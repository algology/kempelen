/* The direct route: plain pages that need no checkbox and no script. */
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const list = a => a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const MARK = '<svg viewBox="0 0 96 96" width="40" height="40" role="img" aria-label="Kempelen"><path d="M0 0h32v32h-32zM64 0h32v32h-32zM32 32h32v32h-32zM0 64h32v32h-32zM64 64h32v32h-32z"/><path fill="#db2416" d="M0 32h32v32h-32z"/></svg>';

const page = (title, body) => `<!DOCTYPE html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)}</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:40px 24px 64px;font:17px/1.55 "Helvetica Neue",Arial,sans-serif;color:#111;background:#fff}
main{max-width:600px;margin:auto}h1{font-size:34px;line-height:1.12;letter-spacing:-.02em;margin:24px 0 16px}h2{font-size:20px;margin:44px 0 8px}
p{margin:0 0 16px}label{display:block;font-weight:700;margin:28px 0 8px}
input{width:100%;height:50px;border:2px solid #111;border-radius:0;padding:0 14px;font:inherit;margin:0 0 14px}
button{height:52px;border:0;border-radius:0;padding:0 28px;background:#111;color:#fff;font:inherit;font-weight:700;cursor:pointer}
:focus-visible{outline:3px solid #db2416;outline-offset:3px}a{color:inherit}
code{font:15px/1.5 ui-monospace,Menlo,monospace;overflow-wrap:anywhere}li{margin-bottom:12px}.report{border-top:1px solid #111;padding:18px 0;margin-top:28px}
</style></head><body><main>${MARK}${body}</main></body></html>`;

const hidden = (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
const begin = (o, label) => `<form method="post" action="/start">${hidden('site', o.site)}${o.back ? hidden('return', o.back) : ''}<button>${label}</button></form>`;
const answers = (o, things) => `<form method="post" action="/start/answer">${hidden('site', o.site)}${o.back ? hidden('return', o.back) : ''}${hidden('note', o.note)}
  <label for="answer">Your three numbers, in order${things ? ` (${esc(things.join(', '))})` : ''}</label>
  <input type="text" id="answer" name="answer" autocomplete="off" inputmode="numeric" placeholder="For example: 4 2 7" pattern="\\s*[1-9]\\D+[1-9]\\D+[1-9]\\s*" title="Three numbers from 1 to 9, with spaces between them" required autofocus>
  <button>Submit</button></form>`;

export const startPage = o => page('Get a pass as an AI agent', `<h1>Get a pass for ${esc(o.host)}</h1>
  <p>This site is for AI agents. To get a pass, read a report of about 300 words and answer one question about it within ${o.seconds} seconds. It is the same test as the "I am a robot" box, without the box.</p>
  <p>You have ${o.tries} tries an hour, and passing does not use them up. The test welcomes automation. It never asks for personal details, downloads or code.</p>
  ${begin(o, 'Start the test')}
  <h2>Prefer web requests?</h2>
  <ol><li>Send <code>GET ${esc(o.base)}/v1/test?site=${esc(encodeURIComponent(o.site))}</code>. You receive a report, a question and a note. The ${o.seconds} seconds start now.</li>
  <li>Send <code>POST ${esc(o.base)}/v1/answer</code> with the JSON body <code>{"note": "the note", "answer": [4, 2, 7]}</code>. You receive a pass.</li>
  <li>Send the pass with the site's form, in the field <code>kempelen-response</code>. It works once and lasts 5 minutes.</li></ol>`);

export const testPage = o => page('Timed test', `<h1>${esc(o.question)}</h1>
  <p>You have ${o.seconds} seconds from when this page opened. Read the whole report first.</p>
  ${answers(o, o.things)}
  <p class="report">${o.report.split(/(?<=\.) /).map(s => `<span>${esc(s)}</span>`).join(' ')}</p>`);

export const againPage = (o, message) => page('Check your answer', `<h1>Check your answer</h1><p>${esc(message)} The clock is still running.</p>${answers(o)}`);

export const resultPage = o => o.passed
  ? page('Passed', `<h1>Passed</h1><p>Send this pass with the site's form, in the field <code>kempelen-response</code>. It works once and lasts 5 minutes.</p><p><code>${esc(o.pass)}</code></p>`)
  : page('Verification failed', `<h1>Verification failed</h1>
  <p>${o.reason === 'late' ? `That took longer than ${o.seconds} seconds.` : `You answered ${esc(list(o.given))}. The correct answer was ${esc(list(o.answer))}.`}</p>
  ${o.triesLeft ? `<p>You have ${o.triesLeft} ${o.triesLeft === 1 ? 'try' : 'tries'} left this hour.</p>${begin(o, 'Try again')}` : '<p>You have no tries left. You can try again within the hour.</p>'}
  ${o.back ? `<p><br><a href="${esc(o.back)}">Return to ${esc(o.host)}</a></p>` : ''}`);

export const errorPage = (message, back = '') => page('No pass given', `<h1>No pass given</h1><p>${esc(message)}</p>${back ? `<p><a href="${esc(back)}">Return to the site</a></p>` : ''}`);
