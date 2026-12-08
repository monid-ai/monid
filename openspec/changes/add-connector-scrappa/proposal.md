# Proposal: add-connector-scrappa

## Why

Scrappa (scrappa.co) is a scraping API with more than 3,800 live-data
operations behind one host and one key: Google (Search, Maps, News,
Images, Autocomplete, Trends, Flights, Hotels, Jobs, Shopping), YouTube,
Trustpilot, Kununu, LinkedIn, Amazon, Indeed, Vinted, Geizhals, idealo,
ImmoScout24, Immowelt, Idealista, Taobao, Baidu and several hundred more
sources. The Scrappa team (hello@marin.sh) adds it to the Monid catalog as
an outside provider.

It is a new kind of entry next to the SERP scrapers already here
(litescrape, cloro, dataforseo): the same Google surfaces, plus sources
none of them carry: DACH review and job sites (Kununu, Trustpilot,
Indeed), European price comparison (Geizhals, idealo), European and
Chinese marketplaces (Vinted, Taobao, Baidu) and property portals
(ImmoScout24, Immowelt, Idealista).

Mechanically it is an easy fit: one host, one `X-API-KEY` header,
synchronous JSON GETs, and one credit per call. Nothing needs a new engine
capability, so the change carries no `design.md` (the AGENT.md rule for a
connector that moves no contract). Two details need care and are the
reason this change is more than a transcription:

- **The vendor states its own bill.** Every response, errors included,
  carries `X-Credits-Charged`, the exact credits the call drew. A few
  operations charge a surcharge or per page, and whether an empty 200 is
  charged differs by operation (measured live, see Billing). The cloro
  pattern (a lifecycle relay into state, claimed by `usage.consolidate`)
  settles the bill at the vendor's number.
- **Scrappa's validator rejects `true` and `false`** on many operations
  (Laravel's `boolean` rule takes `1` and `0`; verified live on
  `flights/one-way`).

## What Changes

- **connectors/scrappa**: 39 synchronous GET endpoints against
  `https://scrappa.co/api`, `presets.auth.header("X-API-KEY")`, 120 s
  request / 125 s run, one pool of Scrappa credits.
  - Google: `search`, `maps/simple-search`, `maps/advanced-search`,
    `maps/reviews`, `maps/business-details`, `google/news`, `images`,
    `search-light/autocomplete`, `google-trends/interest`,
    `google-trends/trending-now`, `flights/one-way`,
    `flights/v2/round-trip`, `google-hotels/search`, `google/jobs`,
    `google/shopping`.
  - YouTube: `youtube/search`, `youtube/video`, `youtube/transcript`,
    `youtube/comments`.
  - Reviews and employers: `trustpilot/company-reviews`,
    `trustpilot/company-search`, `trustpilot/company-details`,
    `kununu/reviews`, `kununu/search`.
  - LinkedIn (public data): `linkedin/company`, `linkedin/profile`,
    `linkedin/jobs/search`.
  - Commerce and price comparison: `amazon/search`,
    `amazon/product/{asin}`, `vinted/search`, `taobao/search`,
    `geizhals/search`, `geizhals/product`, `idealo/search`.
  - Jobs: `indeed/jobs`.
  - Real estate: `immobilienscout24/search`, `immowelt/search`,
    `idealista/search`.
  - China: `baidu/search`.
- **Identities are the vendor's paths** (`scrappa#search`,
  `scrappa#maps/reviews`, `scrappa#amazon/product/{asin}`). No def pins
  `endpoint:`. The vendor's catalog is larger; later changes add
  operations under their own paths with no renaming.
- **One pool, one default card.** The pool is Scrappa credits. The dollar
  price of a credit ($0.30 per 1,000 list, $0.20 per 1,000 on the largest
  pack, scrappa.co/pricing, read 2026-12-08) is the broker card's, not the
  doc's. The provider declares the default card: `PER_UNIT·RESULT`, one
  credit, estimate 1, evidence 0|1. Endpoints inherit it unchanged.
- **The vendor's meter wins.** The provider's lifecycle `start` makes the
  one call, reads `X-Credits-Charged` into state, and returns the response.
  `usage.consolidate` claims a positive charge, so a surcharge or a price
  the card does not know settles as charged, with `usage.mismatch.derived`
  beside it. A zero claim is pruned by the engine, so the evidence says it:
  a 2xx the vendor states was free counts 0 and settles 0. A missing or
  malformed header leaves the derived fold to settle.
- **Two endpoints override the card.**
  - `search` is a `COMPOSITE`: `call` (one credit) plus `proxy_country`
    (one credit on some searches that use the `proxy_country` parameter;
    the vendor counts them per key). The estimate holds the dearer case, the
    evidence reads the surcharge off the stated charge.
  - `maps/reviews` is `PER_UNIT·PAGE`: one credit per page fetched
    (`pages`, 1-50). The estimate is the pages asked for, the evidence the
    stated charge.
- **Booleans travel as `1` and `0`.** The provider's `input.toRequest`
  rewrites every boolean query value (the litescrape array hook is the
  same shape).
- **Errors.** `output.fromError` digests the three body shapes Scrappa
  sends (`{error, code, status}`, `{error, error_code, retryable}` or
  `{error: {code, message}}`, and Laravel validation
  `{message, errors}`) into `{message, code?, raw}`.
- **Strict mirrors.** Every input is `.strict()` and generated from the
  vendor OpenAPI (read 2026-12-08), optionality only, no `.default()`.
  The vendor's alias parameters (`videoId` beside `video_id`, `company_id`
  beside `url`, `query` beside `q`) are not mirrored: one spelling each.
  The `x-required-one-of` rules that survive as optional fields are stated
  in the endpoint notes.
- **Categories.** Two leaves are added to `connectors/categories.ts`:
  `real-estate` and `product-search`.
- **Fixtures** are recorded live (`deno task record`) with a dedicated
  Scrappa account. Contact data is scrubbed by the recorder, reviewer and
  seller identities are replaced by hand, and the long ones are cut to one
  array element. Two error fixtures (a briefly unavailable upstream) are real
  recordings; the 403 out-of-credits fixture is synthetic and says so.

## Billing, measured

Checked on 2026-12-08 with the dedicated key, against the vendor's
source (`ApiTokenMiddleware`, `ApiUsageTrait`, `AddCreditsChargedHeader`)
and live calls:

- Billing is per successful response. A non-2xx draws nothing (401, 403,
  422, 503 all answered `X-Credits-Charged: 0`).
- Out of credits is HTTP **403** with `ran out of credits` in the error
  text, not 402.
- An empty 200 is charged on Maps, Google Search, YouTube, Amazon, Vinted,
  Geizhals and Trustpilot (`X-Credits-Charged: 1`). Google Jobs answered an
  empty 200 at **no charge**. Hence the 0|1 evidence and the header claim.
- `maps/reviews` draws one credit per page the vendor fetched.
- `search` with `proxy_country` draws one extra credit on some calls.

## Non-goals

- The other 3,800 operations (this is the hand-written, highest-value
  subset; more follow in later changes).
- `account/usage` (a free balance read) and the free catalog reads
  (Trustpilot categories and countries, Vinted countries): none helps an
  agent that is already billed through Monid.
- Alias parameters, and the vendor's per-user `use_cache` knobs beyond what
  the OpenAPI lists.
- Any engine, schema or `config.yml` change. `deno task version:check` is
  clean.

## Impact

- New: `connectors/scrappa/`, `openspec/changes/add-connector-scrappa/`.
- Edited: `connectors/categories.ts` (two leaves),
  `connectors/ids.lock.json` (the 39 ids).
