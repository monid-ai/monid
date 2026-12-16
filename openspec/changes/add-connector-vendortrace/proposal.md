# Proposal: add-connector-vendortrace

## Why

VendorTrace (vendortrace.dev) returns live first-party evidence per
company: the technology and vendors it runs, what it has not adopted
yet, hiring, pricing motion, verbatim sentences from the company's own
pages for topics the caller names, and change history. It is the
per-company signal step for a list an agent already has: it answers
what a company's own public footprint shows today, with evidence, and
does not return firmographics or contacts. One bearer key, REST, six
synchronous GETs, no new engine capability.

## What Changes

- **connectors/vendortrace** — 6 endpoints, `Authorization: Bearer`
  auth, base URL `https://vendortrace.dev`:
  - `vendortrace#v1/stack` (`GET /v1/stack`): one company's signals,
    read live. Optional `topics` (caller phrases grouped by topic)
    returns verbatim first-party sentences with page URL, page kind and
    flags, and a per-topic status. Optional `view: "brief"`.
    $0.0005 per complete result; a domain that does not resolve, a
    partial read and a stored repeat settle at zero. 60 s timeouts.
  - `vendortrace#v1/changes` (`GET /v1/changes`): what changed at a
    company between reads. $0.02 per non-empty page.
  - `vendortrace#v1/discover` (`GET /v1/discover`): companies in the
    shared index that match signal filters. $0.02 per non-empty page.
  - `vendortrace#v1/discover/count` (`GET /v1/discover/count`): the
    match count for the same filters. FREE.
  - `vendortrace#v1/funding` (`GET /v1/funding`): recent US private
    funding filings. $0.02 per non-empty page.
  - `vendortrace#v1/launches` (`GET /v1/launches`): recent product
    launches. $0.02 per non-empty page.
- **One credit pool** `default` ("US dollars"): VendorTrace prices in
  dollars, so the doc is the rate card (the Exa / Keenable posture).
- **Settlement follows the API's own receipt.** Every 2xx body carries
  `meta.credits_used` and `meta.usd_cost`. `usage.evidence` counts one
  RESULT when the API charged and zero when it did not;
  `usage.consolidate` returns `meta.usd_cost` as the vendor claim and
  removes the three receipt fields (`credits_used`, `usd_cost`,
  `balance_usd`) from the output. A missing receipt counts zero.
- **`topics` is authored as an object** and sent as JSON text in the
  query string by the stack endpoint's `input.toRequest`, so the API's
  limits (at most 8 topics, 1-10 phrases each, 2-40 characters per
  phrase, topic-name pattern) compile into the JSON Schema and are
  enforced before the wire.
- Fixtures: all `synthetic-`. Bodies were serialized by the VendorTrace
  API itself from a stubbed lookup and trimmed; the 401 body is the
  real one. Replace with `deno task record` when a key is provisioned.
- Live tests: one per endpoint, gated on `liveSkip("vendortrace")`,
  asserting shape only. With a key, `deno task test:live` costs money
  on the paid endpoints: $0.0005 for a complete stack lookup and $0.02
  for each non-empty page (changes, discover, funding, launches). Count
  is free.

## Capabilities

- `vendortrace-connector`.

## Non-goals

- `share` on `GET /v1/stack` (opts a result into VendorTrace's shared
  index): lookups made through the connector are never contributed.
- Private lists, watched-list rechecks, bulk and CSV runs, billing and
  account endpoints: account-scoped, stateful surfaces.
- `POST /v1/stack/bulk`: one company per call keeps settlement exact.

## Impact

New connector tree. No schema/engine contract change — `ENGINE_VERSION`
unchanged, no new `Unit`, no new preset, no new hook, no new category
leaf (`company-enrichment`, `company-news`, `funding-data` already
exist). Six new ids in `connectors/ids.lock.json`.
