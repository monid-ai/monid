# Proposal: add-connector-channel3

## Why

Channel3 (channel3.ai) is the v1 monid-services provider of MR !471
(adaptor `services/shared/providers/adaptors/channel3/`, change
`openspec/changes/add-channel3-provider/`, merged 2026-10-30): one
product catalog across retailers. An agent searches it by text or by an
image URL, resolves a retailer product page to a canonical product, opens
a product by id with every retailer offer and buy link, asks for similar
products, browses a brand, a store, or a category, and looks up the brand
ids, category slugs, and website ids that the product filters take.

Mechanically it is an easy fit: one host, one `x-api-key` header, fifteen
synchronous calls, and no usage meter in any response. Nothing here needs
a new engine capability, so the change carries no `design.md` (the
AGENT.md rule for a port that moves no contract; add-connector-vaquill
is the like case).

It is not a transcription of v1, for three reasons:

- the vendor's OpenAPI has moved since v1 last reconciled against it on
  2026-10-25 (two filters, one locale, a restricted config field, a new
  docs host);
- four v1 behaviors have no like-for-like home in a compiled doc: the two
  `superRefine` rules, `runHint`, the custom `validateInput` that refused
  input in an undeclared location, and `.trim()`;
- billing is three shapes at once (free, flat per call, one-or-nothing
  per page), so litescrape's single provider-level estimate does not
  carry over.

## What Changes

- **connectors/channel3** — 15 synchronous endpoints against
  `https://api.trychannel3.com`, `presets.auth.header("x-api-key")`,
  60 s request / 75 s run (v1's budget; the slowest call in v1's drills
  took 19 s), one pool of Channel3 credits.
  - 5 POST: `/v1/search`, `/v1/image-search`, `/v1/browse`,
    `/v1/similar`, `/v1/lookup`.
  - 10 GET: `/v1/products/{product_id}`, and search / list / detail for
    brands (`/v1/brands/search`, `/v1/brands`, `/v1/brands/{brand_id}`),
    categories (`/v1/categories/search`, `/v1/categories`,
    `/v1/categories/{slug}`), and websites (`/v1/websites/search`,
    `/v1/websites`, `/v1/websites/{website_id}`).
- **Identities are the vendor's paths, which are also v1's ids.** Every
  id derives from `request.path` (`channel3#v1/search`,
  `channel3#v1/products/{product_id}`); no def pins `endpoint:`. v1
  published the same fifteen paths, so nothing keyed by a v1 id is
  renamed.
- **Three billing shapes, one pool.** The pool is Channel3 credits. The
  vendor publishes one credit per search, image search, lookup, browse,
  or similar call and nothing for product detail or the brand, category,
  and website reads (channel3.ai/docs/pricing, read 2026-11-26). The
  page does not say whether a page with no products is charged; a live
  check on 2026-11-30 found it is (the dashboard balance moved across
  one empty page). The dollar price of a credit is the broker card's,
  not the doc's.
  - The ten free reads are `FREE`.
  - `v1/lookup` is `PER_CALL`, one credit. A URL the catalog cannot
    resolve answers 404, which is already zero-billed.
  - `v1/search`, `v1/image-search`, `v1/browse`, and `v1/similar` are
    `PER_UNIT·RESULT`, one credit, each with its own estimate (1) and a
    0|1 evidence over `products`: a 2xx page with no products records 0.
    That is v1's posture (free to the caller; the broker absorbs
    whatever the vendor deducts) in the litescrape D3 shape. A flat
    `PER_CALL` cannot express it, because the engine appends its 1 on
    every 2xx.
  - The two quantities fns sit on those four endpoints, not on the
    provider. A provider-level fn falls through to every endpoint, and
    the `FREE` and flat models have no metered line for it to count.
  - No response carries a meter, so there is no `consolidate` anywhere;
    the tests hold the fifteen draws as literals.
- **Commission-rate fields never reach a caller.** The provider's
  `output.fromResponse` deep-omits `max_commission_rate` (offers) and
  `best_commission_rate` (brands, websites) from every 2xx body. They
  describe the operating account's own affiliate terms, not the product.
  Every other vendor field passes through, including fields the mirror
  has never seen.
- **The vendor's required disclosure rides in the output that carries
  the links.** The six endpoints that return buy links (search, image
  search, lookup, product detail, browse, similar) add a top-level
  `disclosure` holding the vendor's text verbatim. An agent that runs an
  endpoint by id never reads catalog copy, so the notice travels with the
  links (v1's final placement) and no `meta` text carries commission
  wording. An endpoint hook REPLACES the provider's, so each of the six
  repeats the omit before it adds the notice; the six sources are
  byte-identical and intern to one fnTable entry, and a test pins both
  facts.
- **Strict mirrors.** Every input object is `.strict()`, so a misspelled
  field, `base64_image`, or `config.collection_id` is INVALID_INPUT
  before the wire rather than a paid call the vendor half-understood.
  No `.default()` is authored: no field selects a price, so the vendor's
  server-side defaults stand and are stated in each describe.
- **v1's cross-field rules compile as unions, its single-field refines
  as patterns.** `.refine` / `.superRefine` compile to nothing
  (add-schema-refinement-hooks is not implemented). "At least one of
  `query`, `image_url`, `page_token`" on search and "at least one of
  `filters.brand_ids`, `category_ids`, `website_ids`" on browse become
  `anyOf` arms that each require a non-null, non-empty value (litescrape
  D7). The path-id rule (no whitespace, not `.` or `..`) and the two URL
  rules (`image_url` is http(s) on a domain name; lookup `url` is
  http(s)) become `pattern`s, the litescrape / minimax D6 form, so the
  gate does not depend on how `z.url()` options compile.
- **A stray query parameter is refused.** The engine validates only the
  locations a doc declares and forwards the rest, so `queryParams` on a
  body-only endpoint would reach the vendor unvalidated; v1 refused it
  with a custom `validateInput`. The five POST endpoints and the three
  path-only detail endpoints therefore declare an empty strict
  `queryParams` (the dataforseo `zNoQuery` precedent). The same gate
  keeps the vendor's `country` parameter, which only scopes the stripped
  commission rate, off the brand and website reads.
- **Array query parameters use the engine's repeated-key spelling.**
  `website_ids` on product detail and `category_ids` on the brand and
  website search and list travel as `?k=a&k=b`, as v1 sent them. No
  endpoint declares `input.toRequest`.
- **The mirror follows the live OpenAPI, not v1's capture** (read
  2026-11-26):

  | where | v1 | live | here |
  |---|---|---|---|
  | `LanguageCode` / `CountryCode` / `CurrencyCode` | 12 / 20 / 9 values | 13 / 21 / 10: adds `pl` / `PL` / `PLN` | mirrored |
  | `filters.numeric_attributes` | absent | attribute handle to an inclusive `{min, max, unit}` range | mirrored (tasks 1.3) |
  | `filters.requires_sticker` | absent | boolean, default false | mirrored (tasks 1.3) |
  | `config.offer_refresh_timeout_ms` | absent | integer 2000-10000, hidden in the reference, 403 without the entitlement | not mirrored (tasks 1.4) |
  | `x-conversation-id` request header | not sent | recommended, groups analytics by conversation | not sent (tasks 1.7) |
  | documentation host | `docs.trychannel3.com` | redirects to `channel3.ai/docs` | every `docsUrl` rewritten |
  | `Product.sticker_url`, `Website.countries` | absent | new response fields | pass through |
  | `GET /v1/websites` | open (v1's dev drill answered 200 on 2026-11-02) | enabled per account; an account without it gets an error (found live 2026-11-30) | kept, with a note pointing at website search and detail |

  Unchanged: the fifteen paths and methods, required fields, the three
  pagination styles, every `limit` bound, pricing, and the disclosure
  text.
- **v1's `runHint`s fold into copy.** `meta` has no hints field; each
  cross-endpoint pointer ("take a brand id from brand search") becomes a
  sentence in a description or one `meta.notes` entry.
- **Fixtures** are recorded against the live API with a development key
  (tasks 1.6). Until one exists they are `synthetic-` and the change is
  written but not reconciled.
- **Differences from v1 that a caller can observe:**
  - strings reach the vendor as written: `.trim()` is a transform, not
    JSON Schema, so only `min(1)` remains;
  - a stray `body` on a GET endpoint is not an INVALID_INPUT: it fails
    in the transport before any request leaves (see Non-goals);
  - a 2xx body with no `products` array at all records 0, like an empty
    page, where v1 billed it;
  - pre-flight refusals carry the engine's JSON Schema message rather
    than v1's authored sentence;
  - the credit the vendor deducts for an empty page is no longer
    recorded on the run (v1 kept it as the run's cost).

## Capabilities

- `channel3-connector`.

## Precedents

- litescrape: no vendor meter, `PER_UNIT·RESULT` with a 0|1 evidence so
  an empty success records 0 (D3), strict mirrors, unions for one-of
  rules (D7), `.regex()` for URL fields.
- vaquill: path-parameter ids, a `FREE` endpoint beside metered ones,
  provider-level shared fixture chains.
- exa, apollo, octen: `presets.auth.header("x-api-key")`.
- dataforseo: `zNoQuery`, an empty strict `queryParams`.
- vaquill again, and the AGENT.md rule: a port with no contract change
  carries no `design.md`.

## Non-goals

The live OpenAPI lists 56 operations; 41 are not ported.

- **Saved collections, conversations and client tokens, price tracking,
  and product subscriptions** (17 operations) are per-key STATE. A broker
  authenticates every caller with one credential, so one caller could
  list, change, or delete what another created, and a client token would
  be a credential minted on the shared account. v1 reached the same
  conclusion for collections. They need per-caller scoping upstream, or
  the resource model here, in a change of their own.
- **`POST /v1/monetize`** is restricted upstream and returns commission
  rates.
- **The reporting surface** (feedback, clicks, transactions, usage; 4
  operations) reports on the operating account itself.
  `GET /v1/reporting/usage` is a reconciliation tool for the host, not a
  caller endpoint.
- **Product reviews** (2 operations): the POST writes as the shared
  account; the free GET is a candidate for a later change.
- **The experimental pair** (`find-products-in-image`, `sticker`) waits
  for its own change. The first is priced two ways in the vendor's own
  pages (one credit plus one per detected item on the pricing page, five
  credits per call in the OpenAPI) and needs a live measurement first.
- **Fifteen administrative or protocol operations**: the Stripe projects
  surface, the UCP profiles, health, root, and the deprecated
  `GET /v0/websites` (`/v1/websites/{website_id}` takes the same
  domains).
- **Fields left out of the mirror on purpose**, each with its reason in
  a comment at the schema: `base64_image` (v1 refused it and accepted
  an image only by URL), `config.collection_id` (saved collections,
  above), `config.offer_refresh_timeout_ms` (restricted upstream, and it
  adds up to ten seconds to a call), and `country` on the brand and
  website reads.
- **No request header attributes a call to a caller.** `x-user-id` and
  `x-conversation-id` only group analytics inside the shared account.
- **No category leaf.** v1 lists the provider under its e-commerce group
  without a leaf, and no existing leaf describes a cross-retailer product
  catalog (`image-search` is about finding images on the web). Provider
  placement is a hosted concern.
- **No dollar conversion, rate limit, tag, or visibility in the doc.**
  The vendor publishes $0.007 per credit; that conversion, the
  per-workspace limits on the free reads, and listing are hosted.
- **v1's refusal of a stray `body` on a GET endpoint** is not
  reproduced. A doc cannot declare "no body", and refusing input in an
  undeclared location is an engine rule that belongs in its own change
  (tasks 9.4). Today the engine forwards the body and Deno's `fetch`
  refuses a GET that carries one before the request leaves, so nothing
  reaches the vendor and the run fails as a transport error.

## Impact

- New: `connectors/channel3/**` (provider, one shared schema file, 15
  endpoints with their mirrors, 22 provider-level fixture chains, own
  tests for the six link-returning endpoints and a provider suite for
  the rest), fifteen ids in `connectors/ids.lock.json`, this change.
- `connectors/categories.ts` is untouched.
- No schema, compiler, or engine change; `ENGINE_VERSION` untouched and
  `deno task version:check` clean.
- Nothing in monid-services changes with this change. What the hosted
  side owes the connector before it can serve traffic is listed in
  tasks 9.
