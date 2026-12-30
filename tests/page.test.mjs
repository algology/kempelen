/* Checks what search engines and link previews read. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const page = read('index.html').toString(), all = re => [...page.matchAll(re)].map(m => m[1]);
const meta = name => all(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`, 'g'));
const [home] = all(/<link rel="canonical" href="([^"]*)">/g);
const size = png => { assert.equal(png.toString('latin1', 1, 4), 'PNG'); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };

test('the page tells search engines what it is', () => {
  const [title] = all(/<title>([^<]*)<\/title>/g), [description] = meta('description');
  assert.match(title, /reverse CAPTCHA/i);
  assert.match(title, /Kempelen/);
  assert.ok(title.length <= 60, `the title has ${title.length} characters`);
  assert.ok(description.length >= 70 && description.length <= 160, `the description has ${description.length} characters`);
  assert.equal(all(/(<h1)/g).length, 1);
  assert.ok(!meta('robots').some(r => /noindex|nofollow|none/.test(r)));
  const site = JSON.parse(all(/<script type="application\/ld\+json">([^<]*)<\/script>/g)[0]);
  assert.deepEqual([site['@type'], site.name, site.url], ['WebSite', 'Kempelen', home]);
});

test('every file gives the same address', () => {
  assert.match(home, /^https:\/\/[^/]+\/$/);
  assert.deepEqual(meta('og:url'), [home]);
  assert.match(read('sitemap.xml').toString(), new RegExp(`<loc>${home}</loc>`));
  const robots = read('robots.txt').toString();
  assert.ok(robots.includes(`Sitemap: ${home}sitemap.xml`));
  assert.doesNotMatch(robots, /^Disallow: *\S/m);
});

test('a shared link has a picture, and the search icon is a file type that Google lists', () => {
  const [picture] = meta('og:image'), [icon] = all(/<link rel="icon" href="([^"]*\.png)"/g);
  assert.ok(picture.startsWith(home));
  assert.deepEqual(size(read(picture.slice(home.length))), [1200, 630]);
  assert.deepEqual([meta('og:image:width'), meta('og:image:height')], [['1200'], ['630']]);
  assert.ok(meta('og:image:alt')[0]);
  const [w, h] = size(read(icon));
  assert.ok(w === h && w > 48);
});
