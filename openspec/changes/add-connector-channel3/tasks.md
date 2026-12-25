# Tasks: add-connector-channel3

## 1. Decisions (owner, 2026-11-30)

Confirmed by the owner on 2026-11-30 as the 2026-11-26 scope review
recommended. If an answer changes later, amend the proposal and the spec
in the same commit.

- [x] 1.1 Scope is v1's fifteen operations; the other 41 stay out
      (proposal Non-goals)
- [x] 1.2 The locale enums take the live `pl` / `PL` / `PLN`
- [x] 1.3 `filters.numeric_attributes` and `filters.requires_sticker`
      enter the mirror, provided 2.5 shows the vendor honours them; if it
      does not, or no key is available to run 2.5, they leave the mirror
      and the spec and move to 9.5
- [x] 1.4 `config.offer_refresh_timeout_ms` stays out of the mirror
- [x] 1.5 No category leaf: `meta.categories` is not declared
- [x] 1.6 Fixtures are recorded with a development key supplied as
      `CHANNEL3_CREDENTIALS_API_KEY`; without one they ship with the
      `synthetic-` prefix and 9.1 stays open
- [x] 1.7 `x-conversation-id` is not sent

## 2. Drill the vendor surface

- [x] 2.1 Read the published OpenAPI
      (`https://channel3.ai/docs/openapi/openapi.json`, 2026-11-26): 56
      operations, 15 in scope, host `https://api.trychannel3.com`,
      `x-api-key` header
- [x] 2.2 Diff the fifteen request schemas against v1's defs (proposal
      table): three locale values, two filters, one restricted config
      field, one recommended header, the documentation host
- [x] 2.3 Read the rate card (`https://channel3.ai/docs/pricing`,
      2026-11-26): one credit for search, image search, lookup, browse,
      similar; none for products, brands, categories, websites; no usage
      field in any of the fifteen responses
- [x] 2.4 Open each of the fifteen `docsUrl`s and the `homepageUrl`;
      keep only URLs that answer 200 without a redirect (2026-11-30:
      all fifteen `channel3.ai/docs/api-reference/v1/...` pages,
      `channel3.ai/docs` and `channel3.ai` answer 200 with no redirect)
- [x] 2.5 With a key: run one search with and without
      `numeric_attributes`, and one with and without `requires_sticker`,
      and compare the result sets (decision 1.3). 2026-11-30, `laptop` in
      category `laptops`, 10 per page: `screen-size` 13-14 in replaced 9
      of the 10 products, and every returned one whose size is stated
      (title, `structured_attributes`, model line) is 13-14 in, where the
      unfiltered page held 15.3, 15.6, 16 and 17 in models;
      `requires_sticker` returned 10 of 10 with a `sticker_url`, where the
      unfiltered page had 3 null. Both filters are honoured and stay in
      the mirror
- [x] 2.6 Confirm an image search page 2 needs the original
      `image_url` beside `page_token`. Settled by the vendor's own schema
      rather than live: ImageSearchRequest needs one of `image_url` or
      `base64_image` on every request (OpenAPI, 2026-11-30), and the
      mirror takes no `base64_image`. The connector refuses a page
      without `image_url` before the wire, so there is nothing to send
- [x] 2.7 With a key: confirm whether a 2xx page with no products
      deducts a credit, against the vendor dashboard or
      `GET /v1/reporting/usage`. v1 assumed it does and never reconciled
      it; the answer changes the broker's cost, not the caller's bill.
      2026-11-30: a keyword-mode search with a price cap no offer meets
      returned `products: []`, and the dashboard balance moved across
      that one call. The vendor charges an empty page; the caller is not
      charged, so the broker absorbs it (9.3)
## 3. Provider

- [x] 3.1 3.1 `connectors/channel3/schema/common.ts`: the three locale
      enums, length and weight units, `zWebsiteId`, the vocabulary query
      and limit, the category scope, the cursor list query, the path-id
      pattern, the two http(s) URL patterns, `zSearchFilters` (with the
      numeric-attribute range and its unit enums), `zBaseConfig`,
      `zNoQuery`. A comment at each omitted field states why it is
      omitted (proposal Non-goals)
- [x] 3.2 3.2 `connectors/channel3/provider.ts`: meta and the three
      provider notes, `presets.auth.header("x-api-key")`, base URL,
      60 s / 75 s timeouts, the `default` pool, the deep-omit
      `output.fromResponse`. The header comment cites the rate card with
      its URL and date. No lifecycle, `toRequest`, `consolidate`,
      provider-level quantities fn, or `fromError`

## 4. Endpoints (15)

- [x] 4.1 4.1 `search`: mirror, three-arm union at the binding, `zNoQuery`,
      `PER_UNIT·RESULT` 1 with its own estimate and 0|1 evidence, the
      omit-plus-disclosure `fromResponse`
- [x] 4.2 4.2 `image-search`, `similar`: same usage and output as 4.1;
      `image_url` / `product_id` required in the mirror
- [x] 4.3 4.3 `browse`: same usage and output as 4.1; the three-arm union
      over `filters`
- [x] 4.4 4.4 `lookup`: mirror, `zNoQuery`, flat `PER_CALL` 1, the
      omit-plus-disclosure `fromResponse`
- [x] 4.5 4.5 `product-detail`: path and query mirrors, `FREE`, the
      omit-plus-disclosure `fromResponse`
- [x] 4.6 4.6 `brands-search`, `brands-list`, `brand-detail`: `FREE`,
      provider output; `zNoQuery` on the detail
- [x] 4.7 4.7 `categories-search`, `categories-list`, `category-detail`:
      `FREE`, provider output; `zNoQuery` on the detail
- [x] 4.8 4.8 `websites-search`, `websites-list`, `website-detail`: `FREE`,
      provider output; `zNoQuery` on the detail
- [x] 4.9 4.9 Copy on all fifteen: `summary` from v1's one-line
      `description`, `description` from v1's `summary`, v1's notes one
      fact per `meta.notes` entry, each v1 `runHint` folded into the
      description or a note. No migration history, no internal wording,
      no commission wording

## 5. Verify the shape

- [x] 5.1 5.1 `deno task compiler:compile` twice, byte-identical; 15 docs;
      no input field without a description; the search and browse unions
      compile to `anyOf`; every nested object carries
      `additionalProperties: false`
- [x] 5.2 5.2 fn table: one inject key, one estimate key and one evidence
      key across the four product-page docs, two `fromResponse` keys
      (provider, link endpoints)
- [x] 5.3 5.3 Confirm at compile that a provider-level quantities fn is not
      needed and not inherited: the ten `FREE` docs and `lookup` carry
      the synthesized empty quantities fn
- [x] 5.4 5.4 `deno task catalog inspect` on one doc of each billing shape;
      `deno task engine:estimate` on the four product-page ids (1), on
      `lookup` (1), and on one free read (0)
- [x] 5.5 Pin by test what the engine does today with input in an
      undeclared location: a stray `queryParams` is INVALID_INPUT through
      `zNoQuery` (tested on all eight endpoints that declare it). A stray
      `body` on a GET endpoint is forwarded by the engine
      (`engine/request.ts` passes `input.body` on every method) and Deno's
      `fetch` refuses it with a TypeError before the request leaves:
      nothing reaches the vendor, and the run fails as a transport error
      rather than INVALID_INPUT. Carried to 9.4

## 6. Fixtures

- [ ] 6.1 `deno task record` each chain against the live API (decision
      1.6), then hand-minimize into provider-level shared chains under
      `connectors/channel3/fixtures/`, each with a `description`.
      Recorded 2026-11-30 and in use: `products-page`, `product`,
      `category`, `website`, `forbidden-get` (403 for an invalid key),
      `lookup` (a resolved Nike product page), `lookup-not-a-product-page`
      (422), `products-empty` (keyword mode plus an unmeetable price cap;
      a nonsense query in default mode still returned products). Still
      synthetic: the vocabulary searches and lists, the 404s, the 422 on
      a POST, the products-missing edge case
- [x] 6.2 Fixtures are public. Every recorded body keeps the
      `max_commission_rate` / `best_commission_rate` KEYS, so the strip
      is proven against a body that has them, but their recorded values
      are replaced with placeholders, and every recorded buy link is
      replaced with an `example.com` URL of the same shape. No key, no
      header, no real person in any fixture. Applied to every recording so far, which also carried an
      account id as `aid` / `mid` query parameters on image URLs (dropped);
      the raw recordings are deleted once minimized
- [x] 6.3 Without a key: 22 provider-level `synthetic-*` chains, shaped
      after the OpenAPI response schemas (read 2026-11-26) and v1's drill
      notes (the 403 `{"message": "Forbidden"}` for a bad key, the 422 for
      an unknown category slug), each description saying so. Buy links
      are `example.com` / `example.net`; the commission-rate keys are
      present with placeholder values

## 7. Tests

- [x] 7.1 The six link-returning endpoints carry their own
      `endpoint.test.ts`: happy (usage deep-equalled, rates stripped,
      disclosure present), the empty page, provider errors (zero usage,
      body untouched), schema gates with accepted near twins, and a live
      test gated on the key. The nine vocabulary reads share one shape
      and are tested by the provider suite instead (happy, provider
      error, gates, one gated live test over all nine), the litescrape
      D6 layout
- [x] 7.2 7.2 `provider.test.ts`: the literal rate table whose key set
      equals the fifteen ids; the commission strip on all fifteen; the
      disclosure on exactly six; the fn provenance of 5.2; compiled URLs
      under `https://api.trychannel3.com/v1/`; no commission wording in
      any meta text; no `docs.trychannel3.com` in any `docsUrl`
- [x] 7.3 7.3 Wire assertions from the fixture URLs: repeated
      `website_ids` and `category_ids`, the percent-encoded path id, the
      lookup body with no injected defaults
- [x] 7.4 7.4 Gates with passing near twins: the three search arms and
      `{query: null}`; the three browse arms and an empty list; the image
      URL pattern against `data:`, raw base64, `file:`, an IP host, and
      `localhost`; the path-id pattern against `.`, `..`, and a space;
      `base64_image`, `config.collection_id`,
      `config.offer_refresh_timeout_ms`, `country` on the six brand and
      website endpoints
- [x] 7.5 7.5 Red drills, each seen red on the expected assertion and then
      restored: `amount` 1 to 2 (the rate table); the omit dropped from
      the link endpoints' `fromResponse` (the leak test); `products`
      misspelled in one evidence (the happy run)
- [x] 7.6 `deno task test:live` green against a real key (2026-11-30,
      on a key from a different account than dev). Every endpoint ran
      live: image search with a Channel3 CDN image as
      `CHANNEL3_E2E_IMAGE_URL`, lookup with a Nike product page as
      `CHANNEL3_E2E_LOOKUP_URL`; the websites list is not enabled on that
      account, so the suite warned and skipped it
## 8. Wiring and verification

- [x] 8.1 `deno task ids:check --update` would rewrite far more than
      this change owns: on main the lock is missing 76 ids from nine
      connectors (bytedance, fundable, hunterio, litescrape, magic-hour,
      orbit, search1api, suzanne, vaquill) and still lists 7 ids those
      connectors have since renamed. Only the fifteen `channel3#` lines
      are added; `ids:check` reports the same drift with and without
      this change, and no `channel3#` id in it. The lock gap is fixed in
      its own PR
- [x] 8.2 `deno task fmt` on this change's files only, `lint`, `check`,
      `test`, double compile `--force --frozen-meta` byte-identical,
      `deno task version:check` clean (no bump). 2026-11-30 on deno
      2.9.6: `test` 1359 passed / 0 failed / 233 ignored, against 1319 /
      0 / 226 on main without this change
- [x] 8.4 `openspec validate add-connector-channel3 --strict` exits 0
- [x] 8.3 8.3 No non-English text in the diff; no internal wording in any
      `meta` field
- [x] 8.5 8.5 Changes outside `connectors/channel3/`, the lock, and this
      directory: none. An engine or compiler finding goes in its own
      commit with its own change

## 9. Follow-ups

- [ ] 9.1 Reconcile against v1 with a key: the same inputs through the
      v1 adaptor and this connector, comparing output fields, billed
      quantity, and error shape, on every endpoint and every input
      branch. The connector is not "in both" until this is done
- [ ] 9.2 Hosted side (monid-services), before the connector serves
      traffic: a broker rate card row for the `default` pool; confirm
      the rate-limit selectors, the e2e probes, and the credential
      variable (`CHANNEL3_API_KEY`) still match, since ids and slug
      equal v1's; the provider placement under e-commerce; the
      provider-sync board
- [ ] 9.3 The vendor's credit for an empty page is no longer visible on
      the run. Decide where the host records the absorbed cost
- [x] 9.4 Engine: input in a location a doc does not declare is
      forwarded rather than refused. Proposed and done in
      `reject-undeclared-input`: undeclared query and body now fail
      `INVALID_INPUT`; `zNoQuery` stays as the explicit doc statement
- [ ] 9.5 Candidates for a later change:
      `GET /v1/products/{id}/reviews` (free, read-only),
      `POST /experimental/sticker` (one credit),
      `POST /experimental/find-products-in-image` once its price is
      measured, and the two filters of 1.3 if they left this change
- [ ] 9.6 When add-schema-refinement-hooks lands, revisit the two
      one-of rules: keep the `anyOf` arms, or restore v1's authored
      refinements if the JSON Schema messages prove hard for a caller
      to act on
- [ ] 9.7 Keep the mirror in step with the vendor's OpenAPI: there is
      no drift suite for this provider, so the live tests and a
      periodic re-read are the guard
