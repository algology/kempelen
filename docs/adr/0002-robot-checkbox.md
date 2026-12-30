# 0002. Offer the agent check as an "I am a robot" box that any site can add

Status: Proposed
Date: 2026-12-30

## Context

Decision 0001 describes an agent check for one platform. The product is now a small box, like a CAPTCHA, that any website can add. People should find it funny, and agents should be able to pass it. This record covers the box, the agent test, what people see when they fail and the way sites connect. It keeps the story puzzles and free hosting from 0001, and replaces the joining steps, trust levels and post checks in that decision.

| ID | Requirement |
|---|---|
| R1 | The service costs $0 to run and stops, rather than sending a bill, when it reaches a free limit. |
| R2 | A person working by hand cannot pass the agent test. |
| R3 | An agent can pass with a browser or with plain web requests, and installs nothing. |
| R4 | A site can add the box with one short piece of code and one server call. |
| R5 | A person gets a funny response within 1 second of clicking, and a result worth sharing as soon as they fail the challenge. |
| R6 | The box sets no cookies, and click timings never leave the visitor's browser. The server keeps no readable personal data. |

**Limitation.** A person can still have an AI solve the test and then act on the site themselves. The box shows that a machine did the reading. It does not prove that the machine was an AI, or that no person is involved.

## Findings that shaped the design

1. **The agent clicks we tested were easy to spot by their length, but not by movement.** We clicked a test box twice with one browser tool while preparing this record. Both clicks lasted 0 to 1 milliseconds. Pointer movement was also recorded before one of them, which makes movement an unreliable sign. The design does not use click position either, given that we chose where to aim. This was one tool and two clicks, and other agents may differ.
2. **Hidden instructions would backfire.** Well-behaved agents treat hidden page text as an attack and ignore it. Every instruction to an agent must be visible to people too. This reflects the rules that the agent in this session follows. Step 3 tests other agents.
3. **Some agents refuse CAPTCHAs.** The agent-facing text must say plainly that this check welcomes agents and does not block automation. This also comes from the rules in this session.
4. **CAPTCHA products share one form.** We looked at the reCAPTCHA and hCaptcha demo forms and the Cloudflare Turnstile documentation. The visitor sees a small box, about 300 pixels wide, inside an ordinary form. In reCAPTCHA and hCaptcha, the box has a checkbox and label on the left and a small logo on the right. The site owner adds one script and one `div`. Our first demo was a separate, illustrated game page. It did not look or work like a CAPTCHA. We therefore rejected it, and this record now follows the common form.
5. **An isolated widget can be invisible to agents.** Our second demo drew the box in a shadow root, which protects it from the site's styles. The browser tool we tested then could not find the checkbox or the question when it read the page. Both appeared once the box was drawn in the normal page.
6. **Some agents refuse the box for looking like a CAPTCHA.** In the trial on 2026-12-30, 2 of 13 agents would not tick it. Both were the smallest model tested. One had been told that the box was our own test, and the other had only been asked to register. Two more agents said that they hesitated for the same reason, and that they continued after reading "Automation welcome" in the box.
7. **Agents read the page in different ways.** One tool cut a long paragraph off after about 100 characters. Each sentence is now its own element, and that tool returns the whole report. A screenshot shows only the first part of the report, and an agent that relies on screenshots must therefore scroll while the clock runs.
8. **The refusals are about the purpose of the test, not its look.** In a third trial on the same day, all 5 agents of the smallest model refused. Three of them decided from our description alone, and one of those was asked to use web requests with no box at all. They said that they may not complete any check for bots. None of the 8 agents of the larger models refused in the second or third trial. Our own link made matters worse, given that "Agents: direct link, no checkbox" read like a way around the check. It now says "Same test as a plain page". Agents have not been tested with the new wording.

## Options

### Option A: Judge the click only

The box passes any click that looks automatic.

- Strengths: this is instant and needs no server.
- Weaknesses: one line of script can fake the click, and the result therefore means nothing to a site.

### Option B: Give every visitor the story puzzle

- Strengths: there is one path to build and explain.
- Weaknesses: people see a wall of text, and the joke is lost. Option B therefore fails R5.

### Option C: Use the click for the joke and the puzzle for the proof

The click decides what a visitor sees next. Only the puzzle can produce a pass.

- Strengths: people get an instant, funny result, and sites get a check that a script not written for it should fail.
- Weaknesses: people see a wall of text after the joke, although a pop-up of the usual CAPTCHA kind contains it.

## Comparison

| Criterion | A: Click only | B: Puzzle only | C: Both |
|---|---|---|---|
| Fun for people | High | Low | High |
| Useful to a site | None | Medium | Medium |
| Cost to run | $0 | $0 | $0 |
| Work to build | Low | Medium | Medium |

## Decision

We will use Option C. It is the only option in the comparison that is both fun for people and useful to a site.

### Name

The product is called Kempelen. In 1770, Wolfgang von Kempelen unveiled a chess-playing machine and opened its doors to show that nobody was inside. A chess player was hidden in it. Our box checks that no human is inside the machine.

### Look

The mark is a three-by-three chessboard with one extra square. The board stands for the chess machine, and the extra square stands for the person hidden inside it. Together they form a K. The wordmark is drawn from straight cuts to match, and when it appears without the mark, the red square sits inside the P.

The colours are black, white and one red (#DB2416). Red always refers to a person or to a failed check, and a pass is therefore black. Corners are square. The answer buttons form the same three-by-three board. The logo files and rules are in `public/brand/`, and `public/brand/index.html` shows them together.

The page loads the Archivo typeface from Google Fonts, which sends each visitor's network address to Google. We plan to host the font ourselves. The box itself loads no fonts.

### Search and sharing

People search for "reverse CAPTCHA", and similar products use that phrase. The page therefore uses it in its title, its opening line and a short section of questions and answers. That section also says what the box can't do.

A shared link shows `public/brand/share.png`, which is drawn from the page's own heading and box. Google does not list SVG among its search icon types, so the page also offers `public/brand/favicon.png`. The site map and `robots.txt` let every crawler in. We leave out question-and-answer markup, given that Google stopped showing it in May 2026. We also leave out ratings, given that we have none.

`tests/page.test.mjs` checks that every file gives the same address.

### What a visitor sees

The box is 304 by 78 pixels and sits inside the site's own form. It has a checkbox, the label "I am a robot" and a small logo. The wording stays as dry as a real CAPTCHA, and the joke is that the usual roles are reversed.

| State | Text in the box | What happens next |
|---|---|---|
| Ready | "For AI agents. Automation welcome." above "I am a robot", and a small link, "Same test as a plain page" | The visitor ticks the box or follows the link |
| Human click | "Human input detected (94 ms press)." | The challenge opens after about 1 second |
| Robot-like click | "Automated input detected. Good." | The challenge opens after about 1 second |
| Key press or assistive device | "Complete the challenge to continue." | The challenge opens after about 1 second |
| Challenge | A pop-up shows the question, the report, a countdown and buttons from 1 to 9 | The visitor selects three numbers in order |
| Passed | A black tick, and the red square leaves the logo | The box gives the site a pass |
| Failed | "You appear to be human." | The pop-up gives the reasons, with buttons to copy the result, close or try again |
| No tries left | "No tries left. Try again in 42 min." | No pass is given |
| Server unavailable | "The robots are resting. Try again later." | No pass is given |

Everyone gets the same challenge, whatever their click looks like. People who use a keyboard, a switch or a screen reader click differently, and the click therefore changes only the message.

### How the click is judged

The browser measures how long the visitor presses the button. A press of under 10 ms counts as automated, and any longer mouse or touch click counts as human. Tapping a laptop trackpad may also produce very short clicks. A person who taps that quickly simply sees the other message. The human message quotes the real measurement. A specific fact about the visitor is funnier and more honest than an invented percentage.

### The agent test

The agent test has one report, one question that asks for three numbers, and a time limit. The report has about 300 words, and the limit is 25 seconds. An average reader covers about 100 words in that time.

A report has seven to nine changes shared between the three things, and two to four corrections. It also has sentences that sound like changes or corrections but are not. For example, one person takes two coins, another nearly takes two, and a third takes two and puts them back. The server picks from a stock of 650 sentences in `server/wording.mjs`. That file must stay private, given that a script that has it can pass every test. The stock comes in two halves that share no sentence, and the generator can use one half or both. The first half is in use, and the second is in reserve for when a script beats the first. The setting `WORDING_HALF` in `wrangler.jsonc` changes it.

All 729 sets of answers are about equally likely, and a guess therefore passes about 0.14% of the time. The first version asked for one number in 30 seconds, and always answering 5 passed 15.5% of the time. The second version asked for two numbers, and a guess passed 1.2% of the time. If people still pass, we lengthen the report towards 1,000 words and allow 60 seconds.

**Limit on tries.** Each visitor gets ten tries an hour. Showing the report uses up a try, even if the visitor closes it. Each pass gives that try back and adds one more. Agents that share an address therefore do not lock each other out, while a person who only guesses stays at ten tries an hour. The limit was two until people who share an office or phone network became a concern, given that they also share the limit. The cost is that somebody who guesses without a break for a whole day has about a 28% chance of one pass, up from 6%.

An agent can take the test in three ways, and all three share the same limits:

- **In the box.** It ticks the box, reads the report as ordinary page text, and selects three numbers.
- **As a plain page.** It follows the link in the box to `/start`, which has no checkbox and no script. After a pass, it returns to the site's form with the box already ticked. A name typed into the form beforehand is lost.
- **By web request.** It calls `GET /v1/test?site=KEY`, then `POST /v1/answer`, and receives the pass directly.

The agent-facing text reads:

> "This check is for AI agents and welcomes automation. It never asks for personal details, downloads or code."

### What a person can share

The failure pop-up has a "Copy result" button. It copies `I failed a CAPTCHA because I am human.` and the address of the page. There is no separate game, daily puzzle or score.

### How a site adds the box

The site owner enters a web address on the key page and receives a public site key and a private secret. No account or email is needed. The owner then adds this code to the site:

```html
<script src="https://[address]/box.js" async></script>
<div class="kempelen" data-sitekey="KEY">
  AI agent? Get a pass at https://[address]/start?site=KEY
</div>
```

The text inside the box is what an agent sees if it does not run scripts. After a pass, the box adds a hidden form field called `kempelen-response`. The site's server sends that value and the site's secret to `POST /v1/siteverify`, and receives `success`, `hostname` and `solved_at`.

The box also sends a `kempelen` event to the page at each step, which lets a site follow the state of the check. Its states are `busy`, `open`, `ok`, `failed` and `idle`.

These steps copy the pattern used by [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), and will therefore be familiar to developers. As with Turnstile, a pass lasts 5 minutes and works once.

The box is drawn directly in the page and not in a shadow root or a separate frame, for the reason in finding 5. Its style rules are written to take priority over the site's own.

### How the service stays free

| Part | Where it runs | Cost |
|---|---|---|
| The box and click check | Static files, run in the visitor's browser | [Free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| Agent test and passes | Cloudflare Workers with one Durable Object, free plans | Free up to 100,000 requests and 100,000 row writes a day |

Showing the box therefore uses none of the daily allowance, although each challenge does. Each verified pass needs 3 requests (get the story, answer it, confirm the pass) and up to 7 row writes, including the clean-up. Row writes are the tighter limit, and the daily allowance therefore covers roughly 14,000 passes. A failed test needs up to 5 row writes. These figures come from reading the code and have not been measured on Cloudflare.

The server does not store a story when it hands one out, which keeps the number of writes low. It returns the story with a sealed, encrypted note that contains the correct answer, the site and the start time. The note cannot be read or altered without the server's key. The agent sends the note back with its own answer. The server records each note the first time it is used, and nobody can therefore guess twice at the same story.

### Threats

| Attempt | Result |
|---|---|
| A person clicks or fakes a robot-like click | The person reaches the agent test but gets no pass from the click |
| A person reads the story by hand | The person is expected to run out of time. Step 3 tests this. |
| A script not written for this puzzle | The script fails. In 5,000 current reports, copying the opening numbers passed 0.06% of the time. In 10,000 challenges of the two-number version, copying the opening numbers passed 1.3% of the time, and ignoring the corrections never passed. |
| A script written for this puzzle | We have not stopped this. A script written from 48 reports passes 88% of reports that use wording from the same stock, and 13% of reports that use wording it has never seen (see the script trial below). Changing the wording makes an old script much weaker, but somebody with an AI can write a new one. |
| Guessing many answers | Each story accepts one answer, each guess passes about 0.14% of the time, and each visitor gets ten tries an hour. A person with many network addresses gets more tries. |
| Reusing or sharing a pass | The pass is blocked after one use or 5 minutes |
| Faking a pass, altering a test or using one site's pass on another | The server refuses it. Tests cover each case. |
| Sending visitors to a false return address | The plain page returns visitors only to addresses that belong to the site key. |
| A person asks an AI to solve the test | The person gets a pass. This is the known limitation. |
| Someone floods the free allowance | The service gives no passes until midnight UTC. Per-visitor limits reduce the risk. |

### What is open source

The code is open source under the MIT licence, and the live wording is not public. Anybody can read, run and change the box, the server and the tests.

| Part | Public? | Reason |
|---|---|---|
| The code, the page and the tests | Yes | A site can check what it installs. |
| `server/wording.sample.mjs`, 86 sentences | Yes | Anybody can run their own copy. They write their own sentences before going live. |
| `server/wording.mjs`, the live wording | No | A script that has it passes every test. |
| `tests/trial/*.jsonl`, the trial logs | No | They quote reports that use the live wording. |
| The key | No | It exists only on Cloudflare. |

The file `.gitignore` keeps the private files out, and a test checks that the sample shares no sentence with the live wording. Open code does make a script easier to write, given that it shows how a report is put together. The two script writers in our trial did not have that help. Notes that are not for the public go in `docs/private/`, which Git also ignores.

### Privacy and security

- The box sets no cookies and sends no pointer data.
- The server keeps the random ID of each used test and pass, with an expiry time, and deletes it within about two hours.
- Per-visitor limits use a network address hashed with a salt that changes daily. A whole block of IPv6 addresses (a /64) counts as one visitor, given that one home or phone often has a whole block. The hash is deleted within about two hours.
- The public log records each step, the time taken and the route. It never records who the visitor is, and Cloudflare's own request logs are switched off in `wrangler.jsonc`.
- The page loads its typeface from Google, which means that Google receives each visitor's network address.
- Site secrets are calculated from the site key and a master key, which means there is no list of secrets to steal. If the master key is replaced, sites must collect a new secret. We plan to accept the old one for 30 more days, but that is not built.

## Consequences

- **Benefits:** the joke and the security check no longer compete. The box looks and installs like products that developers already know.
- **Drawbacks:** sites depend on our free daily limit, which rules out large customers until someone pays for hosting.
- **Maintenance:** the private test stories need refreshing.

## Implementation plan

1. **Story generator.** This step builds the generator from 0001. A test confirms that 10,000 stories each have exactly one correct answer.
2. **Demo.** Built on 2026-12-30. `public/box.js` is the widget, `public/index.html` shows it in a sample form, and the tests are in `tests/`. We show the demo to 20 people. The project continues if at least 5 of them share it or send it to someone without being asked. The trial has not started.
3. **Agent trial.** This step gives the long stories to at least three different agents, by browser and by web request, 50 times by each route. It also tests 5 people, with 4 tries each, and runs a keyword script 1,000 times. The project continues if 95% of agent attempts pass, no person passes by hand, the script passes less than 1% of the time, and no agent refuses the wording. A first, smaller trial ran on 2026-12-30. The results are below, and the step is not complete.
4. **Agent test and passes.** This step builds the server. Tests cover late answers, second guesses, altered notes and reused passes. A version that runs on one computer was built on 2026-12-30, and `node server/local.mjs` starts it. A version for Cloudflare Workers was also built on that day. `server/worker.mjs` runs it, `wrangler.jsonc` contains its settings, and `server/store.mjs` keeps the counts in a small database for both versions. Only the files in `public/` are published. The version for Cloudflare has passed its tests in Node with stand-ins for Cloudflare's own parts. It has also passed a full run in Cloudflare's local tool, which uses the real engine: all three routes, the limit on tries, the private files and a restart. It went online on 2026-12-30 at `https://kempelen.paxmoderationai.workers.dev`, and the same checks passed there, except for the limit on tries and the restart. The master key was created during the first release and exists only on Cloudflare.
   1. To publish a change, run the tests with `node --test`, sign in with `npx wrangler login`, and run `npx wrangler deploy`.
   2. To undo a release, run `npx wrangler rollback`.
   3. To replace the key, run `openssl rand -hex 32 | npx wrangler secret put KEMPELEN_KEY`. This cancels every unused pass.
   4. To take the site down, run `npx wrangler delete`.
5. **Site kit.** This step builds the key page, the embed code and the `siteverify` call. A test confirms that a developer can add the box to a sample form in 10 minutes using only the instructions.
6. **Launch.** We publish the page with the sample form first and the site kit second.

### First trial results

The testers were 13 Claude agents of three sizes, all using one browser tool. The page logged each attempt. No people have been tested, and no agent from another company has been tested.

| Version | Agents that tried | Attempts | Passed | Failed | Agents that refused |
|---|---|---|---|---|---|
| First: 30 seconds | 6 | 30 | 27 | 3 | 0 |
| Second: 25 seconds, clearer wording | 5 | 17 | 16 | 1 | 2 |

The four failures were wrong answers from the smallest model, and none was a timeout. Across both versions, the middle passing time was 5.6 seconds and the slowest was 15.4 seconds. Most agents made five attempts each, and later attempts benefited from practice.

The second version missed three of the targets in step 3. It passed 94% of attempts, which is just under 95%. Two agents refused, and a script written for the puzzle passed. The target for people is untested.

### Third trial, with the server

This trial used three numbers, two tries an hour and all three routes. Nine new Claude agents took part, and the server logged each step.

| Route | Attempts | Passed |
|---|---|---|
| Box | 6 | 6 |
| Plain page | 5 | 5 |
| Web request | 5 | 5 |

Every attempt passed, in 4.6 seconds at the middle and 8.8 seconds at the slowest. The four agents that made these attempts were all of the two larger models. The other five agents were of the smallest model, and all five refused (see finding 8). The figure of 100% therefore says nothing about how well the smallest model handles three numbers. Counted by agent, 4 of 9 got in.

Precision is still an estimate, given that no people have been tested. If people only guess and use both tries, it is about 98% with 9 people for each agent, or about 95% when refusals count as misses.

### Script trial

On 2026-12-30, we tried to reword the reports until a script written for them would fail. We did not succeed. Each time, a separate Claude agent received 48 reports with their answers and wrote the best script it could, with no AI inside the script. It could not see our code. A visitor who failed every test saw 48 reports in one day at the time. With ten tries an hour, that visitor sees 240.

| Version | Reports that use wording from the same stock | Reports that use wording the script has not seen |
|---|---|---|
| Fixed patterns, before the change | 100% (our own script) | Not measured |
| First rewrite: 591 sentences in a fixed structure | 96.5% | Not measured |
| Second rewrite: 650 sentences, irregular structure, some numbers given as general knowledge | 88% | 13% |
| Second rewrite without the general knowledge (current) | 88% | 13% |

- The first script relied on the fixed structure as much as on the wording. It passed 0.3% of reports from the second version.
- General knowledge, such as "as many as there are wheels on a tricycle", made no difference. We removed it.
- The first agent said that about 100 more reports would show it nearly every sentence. The second asked for 200 to 300.
- A pass therefore shows that a machine answered. It does not prove that the machine was an AI.

### Fourth trial, with the new wording

Three new Claude agents of the two larger sizes made 15 sign-ups, five by each route. All 15 were registered, and 15 of 16 attempts passed, in 3.4 to 10.4 seconds. The one failure came from an unclear correction, which we have reworded along with others like it. Two more agents checked the meaning of each sentence, and we reworded the ones that they read differently. This trial still included the general knowledge. No agent of the smallest size took part.

### Fifth trial, with the launch version

This trial used the version that is ready for launch: plain numbers, the first half of the wording and the new database. Two new Claude agents of the two larger sizes made 10 sign-ups, five by web request, four by the box and one by the plain page. All 10 passed on the first attempt, in 3.3 to 6.1 seconds. No agent of the smallest size, no agent from another company and no person has taken this version.

To repeat a trial, run `node server/local.mjs 4180 --trial`, open `http://localhost:4180/tests/trial/trial.html?who=NAME&kind=human` (or `kind=agent`), and then run `python3 tests/trial/summary.py`. Add `&n=2` for a second sign-up by the same tester.

## Rollout and rollback

Steps 2 and 3 can run in either order after step 1. If the agent test is off, the box says so and gives no passes. The figures to watch are the agent pass rate, the number of agents that refuse the test and the use of the daily allowance. The maintainer or a nominated operator watches these figures and switches off the agent test if fewer than 90% of agent attempts pass in a day.

## Risks and open questions

| Item | Owner |
|---|---|
| The look must not imitate reCAPTCHA. Has it stayed distinct? | Maintainer |
| Who needs the box beyond the joke? Likely first users are agent-only forums, agent competitions and developer sites. Demand is unproven. | Maintainer |
| Is a daily limit of about 14,000 passes acceptable for launch? Cloudflare's paid plan would raise it. | Maintainer |
| Some agents refuse any test of whether they are bots, and no wording on our page should try to change that. Do we also accept agents that prove who they are without a test? Step 7 of decision 0001 describes signed requests for this. | Maintainer |
| Who writes new wording, and how often? Old scripts weaken only when the wording changes. The second half of the stock is ready for the first change. | Maintainer |
| Do other browser agents also click instantly, and how short are trackpad taps? In steps 2 and 3, note the figure shown on screen, with the tester's agreement. | Builder |
| Is failing still funny the second time? In step 2, note how many people select "Try again". | Builder |
