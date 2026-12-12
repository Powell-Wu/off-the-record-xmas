# Off the Record — Christmas Eve

*After you log off, they talk.*

Tell Sebastian one Christmas worry. Watch seven fictional AIs argue over it in a private group chat, then get a practical answer.

[Try the scripted preview](https://powell-wu.github.io/off-the-record-xmas/) · [Advent episode 1](https://powell-wu.github.io/off-the-record-xmas/advent/1/) · [Changelog](CHANGELOG.md)

## v0.1 preview · 13 December 2026 (UTC+8)

The static site runs entirely in the browser. Try the dad example to see the quick acknowledgment, playback, quotes, redaction, sticker and answer card. Every ordinary input plays the same 18-message sample. Advent is a separate scripted story with a teaser. The first door checks December 13 in the viewer’s local time.

The Worker code has local integration coverage with an intercepted upstream. Cloudflare deployment and a live Nebius response are pending account access. No live model, performance or external-user claims are made for this preview.

## Run locally

Use Node 24 and npm. On Windows with restricted script execution use `npm.cmd` and `npx.cmd`.

```sh
npm ci
npm test
npm run pages
npm run preview -- --host 127.0.0.1 --port 4221
```

Visit http://127.0.0.1:4221/off-the-record-xmas/ for the static build. The Pages artifact is the contents of `pages/`. The Worker build uses a separate `dist/` directory and root paths.

1. For live local testing create a private, untracked `.dev.vars` in the project directory. Set `NEBIUS_API_KEY` and run `npm run models` to check the account catalog. Set `NEBIUS_MODEL` to a listed ID with JSON output support and rerun that check. Never use a VITE-prefixed key. See [Nebius quickstart](https://docs.tokenfactory.nebius.com/quickstart) and [JSON output](https://docs.tokenfactory.nebius.com/ai-models-inference/json).
2. Run `npm run dev -- --port 8798` for the local Worker and D1. Missing configuration returns an offline state. Only a successful chat request verifies inference access.
3. With both local servers up and Chrome installed, `npm run browser` exercises the static preview and intercepts the local Worker UI request to test a failure and retry. Screenshots go to ignored `.evidence/`. Set `PREVIEW_URL` to a deployed static URL ending in a slash for a preview-only run.

## Deploy the Worker

Sign in through `npx wrangler login` and verify the intended account with `npx wrangler whoami`. Create a new D1 database using `npx wrangler d1 create off-the-record-xmas`. Copy `wrangler.jsonc` to ignored `wrangler.local.jsonc` and replace the all-zero database ID with the returned ID. Keep the binding name DB. Use a verified serverless model from the account.

```sh
npm run build
npx wrangler d1 migrations apply DB --remote --config wrangler.local.jsonc
npx wrangler deploy --dry-run --config wrangler.local.jsonc
npx wrangler deploy --config wrangler.local.jsonc
npx wrangler secret put NEBIUS_API_KEY --config wrangler.local.jsonc
npx wrangler secret put NEBIUS_MODEL --config wrangler.local.jsonc
```

Enter values only at Wrangler’s prompts. The Worker stays offline until both bindings exist. Verify a new synthetic worry, private reload, denial in another browser, and deletion on the deployed origin. See [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/) and [D1 setup](https://developers.cloudflare.com/d1/get-started/).

## Data and safety

- POST /api/chats accepts one worry up to 320 UTF-16 code units. The Worker caps the request body at 4 KiB, checks the origin, and limits generation attempts to four per IP per fixed minute using a minute-specific digest. A single request has a 30-second upstream timeout. Retries are explicit and count as new attempts.
- The Worker sends the worry to Nebius as data in a separate user message. No model tools are enabled. Output must pass role, sequence, quote, length, answer and content checks. React renders plain text. Keep names, contacts and sensitive details out of the input. Language and pattern filters can miss identifiers and indirect crisis cues.
- Matched crisis inputs bypass comedy. The care screen separates emergency, emotional, legal and medical support. The crisis counselor link is labeled for the US and its territories.
- D1 stores the validated story, a random ID, owner digest and expiry. The submitted worry is never inserted as a field or logged by application code. Model paraphrases may contain details from the worry. Infrastructure and model providers have their own data policies.
- GET and DELETE /api/chats/:id require the original browser’s secure HttpOnly same-site cookie. Links are private. Access expires after 24 hours, with a scheduled purge every 15 minutes. Manual deletion removes the active record immediately. No user analytics or public sharing in this version.

## Prior work, tools and rights

Before the event the builder had a Chinese prototype. The concept, character archetypes, visual planning, English copy drafts and a separate static design mockup predate this build. The headline, acknowledgment, group and other phrases draw on those drafts. Only the rendered mockup informed layout.

This repository began after 16:00 UTC on December 12, 2026. The implementation, generation instructions, playback fixture, avatar art and first Advent episode were made during the event. No earlier implementation or art was imported.

Tools used include Orca, OpenAI Codex (GPT-6), OpenAI image generation, Sharp, Vite, React, TypeScript, Wrangler, Miniflare, D1 locally, Playwright and Chrome. [Avatar prompts and process](art/PROMPTS.md) accompany the masters. See [rights and third-party licenses](LICENSE.md).
