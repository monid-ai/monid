# Proposal: add-connector-pressa

## Why

An agent that finishes a task often has to hand over a document: an invoice, a
report, a resume, a paper. The catalog can find, enrich and generate media, and
it has no way to make that document.

Pressa makes documents. It compiles LaTeX, which language models already write,
into a publication-quality PDF, and it fills ready-made templates with JSON
data for an agent that would rather not write LaTeX. When the source does not
compile, the answer has the TeX log and, for most errors, the cause and the
fix, so the agent can correct it and try again without asking its user.

It fits the connector standard as it is: one base url, one key in a header,
four synchronous JSON calls, a flat unit per finished document.

## What Changes

- **connectors/pressa**: 4 endpoints on `https://api.pressa.dev/api/v1`,
  `X-API-Key` auth, identities equal to Pressa's own paths.
  - `pressa#compile` (POST): LaTeX, and any images, to a PDF.
  - `pressa#public_templates` (GET): the template gallery.
  - `pressa#public_templates/{slug}` (GET): one template's data schema, a
    complete example and instructions.
  - `pressa#public_templates/{slug}/render` (POST): JSON data to a PDF.
- **One finished PDF is one unit.** The two calls that make a PDF are
  `PER_CALL` at 1 unit of the pool `default` ("Pressa documents"), whatever
  the page count. The two that read the gallery are `FREE`. A failed compile
  or a refused request is a non-2xx and settles at nothing, which is Pressa's
  own rule. The pool counts documents and states no price: the price of one
  document stays on the broker card and is still to be agreed.
- **Monid's account stays private.** All callers share one Pressa account, and
  Pressa's answers mention it: the plan, the month's usage, upgrade links, and
  `studio_url`, an editor session inside that account. `output.fromResponse`
  and `output.fromError` keep an allowlist of keys, restate limits from their
  numbers without the plan, and answer a refused key or a used-up month with
  neutral slugs (`provider_unavailable`, `capacity_exhausted`). Advice meant
  for callers without a key is cut from the diagnosis.
- **Account state is not reachable.** `use_stored_assets`, which reads files
  from the account's library, is not an input. Images travel in the request.
- **90 s timeouts on the calls that make a PDF.** Pressa stops one engine
  run at 60 seconds, and a request may wait for a worker or need a second run.
- **Fixtures**: the gallery, a template, a 404 and a refused key are recorded
  from production. Compile and render answers are recorded from a local run of
  Pressa's own API code and carry the `synthetic-` prefix until there is a
  Pressa account for Monid to record them with. Every endpoint has a
  credential-gated live test.

## Capabilities

- `pressa-connector`.

## Non-goals

- Saved templates, the file library and the browser editor. They are state of
  one account, which every workspace here would share.
- `GET /compile?text=`, the same compile as a link. It answers with PDF bytes
  instead of a url.
- An idempotency key. Pressa has none today, so a request repeated after a
  lost connection makes a second document.

## Impact

New connector tree and one `connectors/categories.ts` leaf,
`document-generation`. No new `Unit`, preset or hook, and no engine, compiler
or schema change.
