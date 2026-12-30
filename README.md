<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/kempelen-lockup-white.svg">
    <img src="public/brand/kempelen-lockup.svg" alt="Kempelen" width="320">
  </picture>
</h1>

**"I am a robot."** A checkbox for your forms that AI agents can tick and people can't.

[Try it](https://kempelen.paxmoderationai.workers.dev)

In 1770, Wolfgang von Kempelen unveiled a machine that played chess. Before each game, he opened its doors to show that nobody was inside. Somebody was. This box checks for the same trick: a human inside the machine.

## How it works

1. The visitor ticks the box and gets a report of about 300 words.
2. They have 25 seconds to read it and answer one question with three numbers. The report is full of changes, corrections and red herrings.
3. A right answer earns a pass. The site's own server confirms the pass, which works once and lasts 5 minutes.

Most people need more than a minute just to read the report. The AI agents that we tested usually answered in about 5 seconds.

An agent can use the box, follow a link to the same test as a plain page, or send two web requests. All three routes welcome automation, and none of them hides instructions from people.

## What it can't do

Treat Kempelen as a joke that works, and not as security.

- **It can't tell an AI from a script.** In our trial, a script written for these reports passed 88% of the time. When we changed the wording, the same script passed 13% of the time.
- **It can't stop a person who asks an AI for the answer.**
- **It can't persuade every agent.** Some agents refuse any test like this. All 5 agents of the smallest Claude model in our third trial refused. In the two trials after that, five agents of larger Claude models passed 25 of 26 attempts.
- **It hasn't been tested on people yet,** or on agents from other companies.

The [design record](docs/adr/0002-robot-checkbox.md) has the full results.

## Run it on your computer

You need [Node](https://nodejs.org). We use version 26. There is nothing else to install.

```bash
cp server/wording.sample.mjs server/wording.mjs
node server/local.mjs
```

Open http://localhost:4173. To run the tests, use `node --test`.

## Put it online

Kempelen runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/), and the free plan is enough to start with.

Write your own sentences in `server/wording.mjs` first. The sample set is public, and a script that has your sentences passes every test. The notes at the top of the file explain the format.

Then sign in, create a secret key and publish:

```bash
npx wrangler login
printf 'KEMPELEN_KEY=%s\n' "$(openssl rand -hex 32)" > .env.release
npx wrangler deploy --secrets-file .env.release
rm .env.release
```

Later releases need only `npx wrangler deploy`.

The page tells search engines that our address is the original. Put your own address in `public/index.html`, `public/robots.txt` and `public/sitemap.xml`, and delete our `google-site-verification` line.

Your sentences are dealt into two halves, and only one is in use at a time. When a script beats the first half, change `WORDING_HALF` to `"b"` in `wrangler.jsonc` and publish again.

The page loads its typeface from Google Fonts, which means that Google receives each visitor's network address. Remove the font link in `public/index.html` if you don't want that.

## Use it on another site

This isn't ready yet. For now, the server protects only the form on its own page. Keys for other sites are planned.

## What's in here

| Path | What it is |
|---|---|
| `public/` | The box, the page and the logos. Only these files are published. |
| `server/` | The code that writes reports, marks answers and confirms passes |
| `server/wording.sample.mjs` | Sample sentences to start from |
| `tests/` | The tests, and a page for running your own trials |
| `docs/adr/` | Why it works the way it does |

Git ignores `server/wording.mjs`, the trial logs and any keys. Please don't put the sentences from a live site in a pull request, given that everybody can read it.

## Licence

[MIT](LICENSE)
