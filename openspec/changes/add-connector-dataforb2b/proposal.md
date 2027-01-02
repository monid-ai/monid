# Proposal: add-connector-dataforb2b

## Why

DataForB2B answers the list-building half of a B2B job: find the people or
companies that match structured criteria, then turn a match into a contact.
Its people search filters on current AND past employment, title, skills,
education, languages, certifications, and the current employer's funding,
open jobs and tech stack; its company search filters on industry, size,
headcount growth, headquarters and office locations, funding and tools
used. Enrichment then returns the full work history plus a work email, a
personal email and a mobile number, contact data being charged only when
found.

It fits the connector standard without stretching it: one base URL, one
header key, three synchronous JSON routes, and a per-response receipt
(`credits_used`) on every success.

## What Changes

- **connectors/dataforb2b** — 3 synchronous endpoints against
  `https://api.dataforb2b.ai`, auth header `api_key`, two credit pools, a
  provider-level `output.fromError` over the `{detail}` envelope, and a
  provider-level `usage.consolidate`.
  - `search/people` and `search/companies` — the recursive filter grammar
    (`connectors/dataforb2b/schema/filters.ts`): an `{op, conditions}` group
    (`and`, `or`, `not`) of `{column, type, value, value2?}` leaves and
    nested groups. The operator list is per search, as documented. `count`
    is REQUIRED at the binding (it is the estimate's basis). People search
    adds `rank_query` and `max_per_company`.
  - `enrich/profile` — one arm per `enrich_*` flag, so the vendor's "at
    least one flag is true" rule is enforced at the gate instead of costing
    a 422 round trip. `company_domain` is passed through.
- **Two pools, because the vendor keeps two balances** (pricing page, read
  2026-12-16). `records` is the plan's monthly volume: 1 per search result,
  1 per profile, 1 per work email found. `contact_usd` is the prepaid
  contact-credit balance, priced in dollars: 0.03 per personal email found,
  0.15 per mobile number found.
- **The receipt bills records.** The provider consolidate claims
  `credits_used` as `records` and plucks it out of the output (D27).
  Contact credits are on no receipt, and a claim replaces the whole fold, so
  `enrich/profile` overrides it: it claims the receipt only when no contact
  item came back, and lets the card bill otherwise. Accounts created before
  2026-10-24 are on an earlier card: their receipt bills and the run reports
  `usage.mismatch.derived`.
- 6 provider-level fixture chains: 3 recorded live (the empty search, the
  402 and the 404, the first two bound to `{{request.url}}`) and 3
  `synthetic-` ones (the successful answers, in the documented shape, with
  invented people and companies); 18 replay tests, and 3 live tests gated on
  `DATAFORB2B_API_KEY`.

## Capabilities

- `dataforb2b-connector`.

## Non-goals

- The remaining DataForB2B routes (company enrichment, reverse email, post
  and job search, typeahead, count) arrive in follow-up changes.
- Batch enrichment (`profile_identifiers`) is not described; the endpoint
  documents one person per call.
- No new category leaf: `people-enrichment` and `company-enrichment` exist.

## Impact

New connector tree plus three ids in `connectors/ids.lock.json`. No new
`Unit`, preset, hook, category or compiler change, and no engine bump.
