# Proposal: add-connector-metix

## Why

Metix AI is people, job, company and academic data searched with one boolean
grammar: 900M profiles, 90M job postings and 30M companies, plus researchers,
the papers they wrote and the institutions on those papers. For a person found
that way it also returns contact details. An agent that has learned one Metix
search can write all six.

Three things make it a clean fit for the connector standard rather than a new
engine capability.

**The rate card is machine-readable, and it reconciles.** Every billable route
in Metix's own `GET /contract` carries a `quota` block stating
`dynamicCost.formula` (the settle), `preflightMaxCost.formula` (the estimate),
`resultPath` (what to count) and a `priceVersion`. The models in this connector
are a transcription of that block at `usage-pricing-v2026-11-30`, not an
interpretation of prose. It was checked rather than assumed: a 68-call drill
over the searches and reads on 2026-12-30 predicted 2682 credits and the
measured `key_quota` delta was 2682. The contact endpoints were reconciled
separately, a repeat inside the free window included. `GET /contract` needs no
key, so anyone can check the transcription.

**It is a two-call vendor, and says so.** Every search returns encrypted string
IDs and no record data; a second call turns up to 100 IDs into records. No
endpoint does both. The vendor names this the most common integration mistake
against its API, because code written as though one call does both reads an
empty payload and concludes the dataset is empty. That is a `meta.description`
problem, which is exactly where `discover` reads, so every search doc names the
read that completes it.

**A miss is free almost everywhere.** A structured search, a read and a contact
unlock cost nothing when they find nothing. Two endpoints differ, and both say
so: the natural-language people search draws a flat base on any 2xx, and a
contact probe is billed for its answer, `absent` included.

## What Changes

- **connectors/metix**: 15 synchronous endpoints against
  `https://mira-api.metix.ai`, bearer auth, one credit pool, no lifecycle. That
  is every billable route Metix publishes.
  - 6 structured searches:
    `POST /v1/{people,jobs,companies,researchers,papers,institutions}/query`.
  - 1 natural-language search: `POST /v1/people-search`.
  - 6 reads: `POST /entity/v1/{profiles,jobs,companies,researchers,papers,
    institutions}/detail-by-id`.
  - 2 contact routes: `POST /v1/contact/probe` (does a value exist) and
    `POST /v1/contact/unlock` (the value itself).
- **The vocabulary is deliberately NOT mirrored.** `where` is an opaque object,
  as pdl's `zEsQuery` is. The field list per dataset, with the operators each
  field takes, is public at `GET /contract` (`querySpecByEntity`) and on one
  teaching page per dataset, both readable without a key; the describes link
  the page. The vendor refuses an unknown name with HTTP 400
  `unsupported_query_field` before anything is charged. Pinning the list in a
  compiled doc would drift the moment the vendor adds a field, and a stale pin
  rejects valid requests locally. What the describes DO carry is the grammar,
  which is stable: three composers, eight operators, exactly one operator per
  leaf, and the scopes each dataset declares. `order_by` and `paper_match` are
  listed and not pinned for the same reason. The contact kinds ARE pinned:
  each is a billed line with its own price.
- **Block rates.** A search is `PER_UNIT` with `every: 25` over the IDs
  returned, a read `PER_UNIT` with `every: 5` over the records found. A block
  draws 1 credit on people, jobs and companies and 3 on the research datasets.
- **Two composites.** `POST /v1/people-search` is a flat `PER_CALL` base of 5
  AND the per-25 line; its quota block is `chargeOn: 2xx`, so the base is drawn
  on an empty answer too. `POST /v1/contact/unlock` is one line per contact
  kind, each a flat rate per value found.
- **`size` REQUIRED at every search binding.** The vendor's default is 100 and
  its ceiling is 10000, which would make a pre-run estimate meaningless, so
  the caller states the cap (design D25). The mirrors stay optional; the
  tightening is derived at the binding.
- **Strict bodies everywhere, the reads included.** The vendor declares
  `additionalProperties: false` on the searches and the contact routes but not
  on the reads, where it ignores a key it does not know and bills the call.
  Sending `_sourc` for `_source` returned, and charged for, the whole record.
  The reads accept `source`, the vendor's own alias, by name.
- **`output.fromError` separates the account's problems from the caller's.**
  One operator key serves every caller. The 402 message states that account's
  balance and links to its top-up page, and a 429 names which of the account's
  limits was reached. So errors about the request keep their code, message and
  docs link; a 429 keeps its delay; everything else, a code this connector has
  never seen included, becomes `provider_unavailable`.
- **The contact endpoints lift the vendor's receipt.** They are the only routes
  that report a charge, as `summary.charged_credits`, so they are the only ones
  with a `usage.consolidate`. Metix charges an account once per person and kind
  every 30 days and returns a repeat free, so `usage.evidence` counts the
  values it CHARGED for rather than the values found: a zero claim is pruned,
  and the fold has to agree that a repeat costs nothing. That window belongs to
  the operator's account, so the marks that reveal it (`charge_note`,
  `first_unlocked_at`) are dropped along with the billing fields. Otherwise one
  caller could learn when another looked the same person up.
- **Vendor behaviours the descriptions and notes carry**, each found by calling
  rather than reading:
  - An ID this API did not issue is refused with 400 `invalid_id`, NOT
    reported as not found, and one dataset's ID sent to another dataset's read
    is the same refusal.
  - `total` is banded: an exact integer below 100000 and the string
    `"100000+"` at or above it.
  - `next` is absent on the last page.
  - A probe that says `absent` is not proof: an unlock then found a work email
    for one such person.
- **No new capability.** No schema change, no engine change, no new hook, no
  taxonomy change: `people-enrichment`, `company-enrichment`, `jobs` and
  `academic-search` all exist in `connectors/categories.ts`. Hence no
  `design.md`.

## Impact

- `connectors/metix/**` (new), `connectors/ids.lock.json` (+15 ids).
- Nothing else. The engine, the schema, the compiler and the category registry
  are untouched.

## Open items, stated rather than hidden

- **The research datasets are Experimental at the vendor.** Their six routes
  carry `maturity: experimental` in `GET /contract`: routes, field names and
  prices are the contract, while the data behind them and the ranking can still
  move. Each endpoint's notes say so.
- **Timeouts are measured.** The per-endpoint numbers are in the provider
  comment. The slowest call seen is 11.64 s, and `wait_ms` on the unlock is
  capped at 30 s by the vendor, so every endpoint stays sync under 60 s.
- **Fixtures: real where the data is public, synthetic where it is a person.**
  The jobs, companies, papers and institutions chains are recordings, read in
  full before committing. The people, researcher and contact chains are
  synthetic on purpose, because each record is a real individual and this
  repository is public.
- **A drift suite is offered but NOT included here.** `GET /contract` is the
  surface a `metixSuite` in `scripts/drift/` would poll, which would make a
  Metix repricing fail in CI before it bills a buyer wrong. It needs no key,
  but `scripts/drift.ts` requires one of every suite and exits 2 without it, so
  the suite needs a small change to the runner first.
