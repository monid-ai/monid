# Tasks: add-connector-scrappa

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI
      (`https://scrappa.co/api/docs/openapi.json`, 2026-12-08): 3,831
      paths, host `https://scrappa.co/api`, `X-API-KEY` header, an
      `x-credits` cost on every operation
- [x] 1.2 Pick the scope: 38 operations (proposal What Changes)
- [x] 1.3 Read the vendor's billing code: per-response billing, the
      `X-Credits-Charged` header, the 403 out-of-credits body
- [x] 1.4 Measure empty results live on Maps, YouTube,
      Amazon, Vinted, Trustpilot and Geizhals (charged) and Google Jobs
      (an empty 200 was free)
- [x] 1.5 Verify the boolean quirk live (`exclude_basic=true` answers 422,
      `1` answers 200) and the repeated `airlines[]` key
- [x] 1.6 Open each `docsUrl`; keep the ones that answer 200

## 2. Provider

- [x] 2.1 `provider.ts`: header auth, base URL, timeouts, credit pool,
      default card, lifecycle relay, consolidate claim, boolean hook,
      error digest
- [x] 2.2 `provider.test.ts`: rate table, meter claim, mismatch, free 2xx,
      malformed header, surcharge, per-page, booleans, strict input,
      errors, one interned settle

## 3. Endpoints

- [x] 3.1 Generate every `schema/inputs.ts` from the OpenAPI, then review
- [x] 3.2 Write `endpoint.ts` with product-style `meta.description` and
      `notes`
- [x] 3.3 Record one happy fixture per endpoint with `deno task record`;
      record the 401 and 422; scrub and minimize
- [x] 3.4 `endpoint.test.ts` per endpoint: replay (usage, untouched body,
      main result group), the provider-error replay, the schema gate with its
      near-twin (shared checks in `test-helpers.ts`) and a gated live test
      that asserts the usage shape, not an amount

## 4. Gates

- [x] 4.1 `deno task check`, `deno task test`, `deno task lint`,
      `deno task fmt --check`
- [x] 4.2 `deno task compiler:compile` twice, byte-identical with
      `--frozen-meta`; `deno task version:check`
- [x] 4.3 `deno task ids:check --update` for the 38 ids
- [x] 4.4 `deno task test:live connectors/scrappa/` against the dedicated
      account

## 5. Follow-ups

- [ ] 5.1 Hosted side (monid-services): a broker rate card row for the
      `default` pool; the credential variable `SCRAPPA_CREDENTIALS_API_KEY`
      for the hosted account; provider placement
- [ ] 5.2 More operations in later changes (the vendor lists 3,800+):
      Google Maps photos and posts, Google Finance, Google Scholar,
      Booking, Tripadvisor, Glassdoor, Reddit, TikTok, Instagram, eBay,
      AliExpress, Zalando, Otto, Bol, Allegro, Hemnet, Boligsiden,
      Zillow, and the car portals
- [ ] 5.3 Keep the mirror in step with the vendor's OpenAPI: there is no
      drift suite for this provider, so the live tests and a periodic
      re-read are the guard
