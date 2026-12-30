/* Writes the timed report and works out its answer. Only the server may load this file. */
import {WORDING} from './wording.mjs';
const WORDS = ['zero','one','two','three','four','five','six','seven','eight','nine'];
const NAMES = ['Priya','Sam','Noor','Theo','Mei','Omar','Ivy','Jonas','Lena','Kofi','Rosa','Ash','Yuki','Dev','Finn','Zara',
  'Amir','Bea','Cleo','Dara','Elif','Gus','Hana','Igor','Juno','Kit','Lars','Mina','Nico','Otto','Petra','Quinn',
  'Ravi','Sofia','Tariq','Uma','Vera','Wes','Ximena','Yusuf','Anouk','Boris','Chidi','Della','Emre','Freya','Goran','Heidi'];
// The place, another place, and three things to count, each with its plural.
export const THEMES = [
  ['in the lobby','on the roof',['llama','llamas'],['pillow','pillows'],['lamp','lamps']],
  ['in the lab','in the garage',['toaster','toasters'],['fork','forks'],['plate','plates']],
  ['on the server','on the ledge',['pigeon','pigeons'],['badge','badges'],['ticket','tickets']],
  ['on the dock','in the boat',['teapot','teapots'],['spoon','spoons'],['cushion','cushions']],
  ['in the drawer','in the bin',['battery','batteries'],['magnet','magnets'],['coin','coins']],
  ['in the safe','in the van',['wig','wigs'],['hat','hats'],['mask','masks']],
  ['in the lift','in the car park',['goose','geese'],['umbrella','umbrellas'],['balloon','balloons']],
  ['on the desk','on the stairs',['cactus','cacti'],['mug','mugs'],['candle','candles']],
  ['in the printer','in the scanner',['ghost','ghosts'],['stapler','staplers'],['envelope','envelopes']],
  ['in the bath','in the shed',['trombone','trombones'],['towel','towels'],['sponge','sponges']],
];
const ASIDES = [
  () => 'The lights flicker, and everybody agrees not to mention it.',
  p => `${p} asks whether this is really in the job description.`,
  () => 'Somebody has taped a strongly worded note to the wall.',
  () => 'A phone rings twice, stops, and is never spoken of again.',
  p => `${p} is wearing two different shoes and hopes nobody has noticed.`,
  () => "It is nearly four o'clock, which is nobody's favourite time.",
  p => `${p} blames the weather, although it is perfectly pleasant outside.`,
  () => 'An alarm goes off in another building and is politely ignored.',
  p => `${p} takes a long phone call about something else entirely.`,
  p => `${p} has brought a spreadsheet, and nobody asks to see it.`,
  () => 'The kettle boils for the third time without producing any tea.',
  p => `${p} says "per my last email" out loud, to a person.`,
  () => 'A meeting about this has been moved to a smaller room.',
  p => `${p} nods wisely and writes down the wrong number.`,
  () => 'Everyone pauses to watch a printer do absolutely nothing.',
  p => `${p} has seen worse, and describes it for eight minutes.`,
  () => 'The form for this exists, but only as a fax.',
  p => `${p} eats a sandwich in a way that feels judgemental.`,
  () => 'A bell rings, and nobody can say which bell.',
  p => `${p} claims to have a system and will not explain it.`,
  () => 'The safety poster on the wall is signed by six managers.',
  p => `${p} is on day two of a five-day apology.`,
  () => 'Music plays quietly from somewhere it should not.',
  p => `${p} checks a watch, sighs, and checks the other watch.`,
];
export const SECONDS = 25, MIN = 290, MAX = 310;

const random = seed => () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const wordCount = s => s.trim().split(/\s+/).length;
// Fills in one sentence. A choice such as {is|are} follows the number of things.
const fill = (text, n, words) => {
  const s = text.replace(/\{([^}]+)\}/g, (_, k) => k.includes('|') ? k.split('|')[n === 1 ? 0 : 1] : words[k]);
  return s[0].toUpperCase() + s.slice(1);
};
/* The stock comes in two halves, 'a' and 'b', with no sentence in common. A script written for one
   half has never seen the other. Leave the half out to use everything. */
const half = (list, name) => name ? list.filter((_, i) => i % 2 === 'ab'.indexOf(name)) : list;
const stocks = new Map();
function stock(name = '') {
  if (!stocks.has(name)) {
    const lines = WORDING.map((line, i) => ({...line, i})), of = kind => half(lines.filter(l => l.kind === kind), name);
    const [opening, adds, takes, nothing, fixes, keeps] = [...'^+-=>~'].map(of);
    // Some false corrections say nothing about a number, so they can also be about people who changed nothing.
    stocks.set(name, {opening, adds, takes, nothing, fixes, keeps, vague: keeps.filter(l => !/moved|did|\{[dw]\}/.test(l.text))});
  }
  return stocks.get(name);
}

export function make(seed, name) {
  const from = stock(name), rnd = random(Math.imul(seed, 7919) + 104729);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[int(0, a.length - 1)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const other = n => { let m; do m = int(1, 5); while (m === n); return m; };
  // One thing's story. Choosing the ending first makes every number equally likely, so no guess is better than another.
  const track = (count, fixes) => {
    const end = int(1, 9);
    for (;;) {
      const start = int(1, 9), moves = Array.from({length: count}, () => { const said = int(1, 5); return {sign: rnd() < .5 ? 1 : -1, said, real: said}; });
      for (const m of shuffle(moves).slice(0, fixes)) m.real = other(m.said);
      // The count may never fall below nothing, either as first told or as corrected.
      const ends = ['said', 'real'].map(k => moves.reduce((v, m) => { v += m.sign * m[k]; return v < 0 ? NaN : v; }, start));
      if (!Number.isNaN(ends[0]) && ends[1] === end) return {start, moves, end};
    }
  };
  for (let attempt = 0; attempt < 2000; attempt++) {
    const [place, elsewhere, ...nouns] = pick(THEMES), names = shuffle(NAMES), used = [];
    const spot = s => s.replace(/^\w+ /, '');
    // The number of moves and corrections varies from thing to thing, so their pattern gives nothing away.
    const share = (total, least, most) => { const a = [least, least, least]; for (let n = total - 3 * least; n > 0;) { const i = int(0, 2); if (a[i] < most[i]) { a[i]++; n--; } } return a; };
    const counts = share(int(7, 9), 1, [5, 5, 5]), fixes = share(int(2, 4), 0, counts);
    const things = nouns.map(([one, many], i) => ({one, many, ...track(counts[i], fixes[i])}));
    const some = (x, n) => `${WORDS[n]} ${n === 1 ? x.one : x.many}`;
    const list = a => a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
    // No sentence is used twice in a report.
    const say = (lines, {n = 2, ...words}) => {
      let line; do line = pick(lines); while (used.includes(line.i));
      used.push(line.i);
      return fill(line.text, n, {p: place, s: spot(place), e: elsewhere, f: spot(elsewhere), B: /\{B\}/.test(line.text) ? names.pop() : '', ...words});
    };
    const lines = [{text: say(from.opening, {list: list(things.map(x => some(x, x.start)))})}];
    const insert = (after, line) => lines.splice(int(after, lines.length), 0, line);
    const waiting = things.map(x => [...x.moves]);
    for (const i of shuffle(counts.flatMap((n, i) => Array(n).fill(i)))) {
      const m = waiting[i].shift();
      m.who = names.pop();
      lines.push(m.line = {thing: i, move: m, text: say(m.sign > 0 ? from.adds : from.takes, {A: m.who, n: m.said, x: some(things[i], m.said)})});
    }
    const all = things.flatMap(x => x.moves);
    for (const m of all.filter(m => m.real !== m.said)) insert(lines.indexOf(m.line) + 1, {text: say(from.fixes, {A: m.who, d: WORDS[m.said], r: WORDS[m.real]})});
    for (const m of shuffle(all.filter(m => m.real === m.said)).slice(0, int(0, 2))) insert(lines.indexOf(m.line) + 1, {text: say(from.keeps, {A: m.who, d: WORDS[m.said], w: WORDS[other(m.said)]})});
    // A sentence that changes nothing never mentions more things than are there at that point.
    const nothing = () => {
      const at = int(1, lines.length), i = int(0, 2), before = lines.slice(0, at).filter(l => l.thing === i);
      const there = Math.min(...['said', 'real'].map(k => before.reduce((v, l) => v + l.move.sign * l.move[k], things[i].start)));
      if (there < 1) return nothing();
      const A = names.pop(), n = int(1, Math.min(5, there));
      lines.splice(at, 0, {text: say(from.nothing, {A, n, x: some(things[i], n)})});
      if (rnd() < .2) insert(at + 1, {text: say(from.vague, {A})});
    };
    for (let i = int(2, 5); i > 0; i--) nothing();
    const asides = shuffle(ASIDES), full = () => lines.map(l => l.text).join(' ');
    while (wordCount(full()) < MIN && asides.length && names.length > 2) insert(1, {text: asides.pop()(names.pop())});
    const text = full(), words = wordCount(text);
    if (words >= MIN && words <= MAX) {
      const many = things.map(x => x.many);
      return {text, words, things: many, answer: things.map(x => x.end), question: `How many ${list(many)} are ${place} at the end?`, used};
    }
  }
  throw new Error('No challenge for seed ' + seed);
}
