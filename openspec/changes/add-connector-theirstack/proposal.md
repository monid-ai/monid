# Proposal: add-connector-theirstack

## Why

TheirStack (theirstack.com) sells job postings, technographics and buying
intents: job postings collected from company career sites, ATS platforms
and job boards, the technologies and buying-intent topics each company's
jobs mention, and the companies behind them. The catalog has job-board
scrapers and people and company enrichment, but no aggregate job search
and no technographics provider. One API key sent as
`Authorization: Bearer`, billed in TheirStack API credits.

## What Changes

- **connectors/theirstack** — 8 endpoints, ids from the native paths:
  `v1/jobs/search`, `v1/jobs/search/count`, `v1/companies/search`,
  `v1/companies/search/count`, `v1/companies/technologies`,
  `v1/companies/buying_intents`, `v0/catalog/keywords`,
  `v0/catalog/locations`.
- **The pool is TheirStack API credits**, at the published rates
  (theirstack.com/en/docs/pricing/credits, 2026-12-07): the job search 1
  credit per job returned and the company search 3 per company
  (`PER_UNIT`·`RESULT` over `data`); the two company lookups 3 credits
  when anything comes back, whatever the number of rows; the two counts
  1 credit when anything matches, whatever the total; the two catalogs
  `FREE`. Every recorded call's `X-Credits-Charged` header matched the
  fold (2 jobs = 2, 2 companies = 6, a lookup = 3, an empty lookup = 0, a
  count = 1).
- **Input mirrors generated from TheirStack's OpenAPI document**
  (api.theirstack.com/openapi.json, 2026-12-07), strict, optionality
  only. Left out: deprecated fields, the filters that read the account
  behind the key (reveal state, company lists, CRM statuses), and two
  internal keys. `limit` defaults to the vendor's 25 at the binding and
  is capped at the documented 500.
- **Fixtures recorded live** with a TheirStack key and hand-minimized
  into shared chains; two are synthetic (a zero count, and the 402 with
  no credits left, copied from TheirStack's own error).

## Capabilities

- `theirstack-connector`.

## Non-goals

- **Account surfaces** — company lists, saved searches, webhooks,
  exports, the credit balance and the reveal filters read or write the
  one TheirStack account a broker shares between callers.
- **Datasets** — bulk files delivered by signed credentials, not per
  call.
- **A `usage.consolidate` on `X-Credits-Charged`** — the settle envelope
  carries no headers and no endpoint needs a lifecycle; the fold matches
  the header on every recording.
