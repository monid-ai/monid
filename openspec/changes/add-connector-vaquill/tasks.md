# Tasks: add-connector-vaquill

## 1. Drill the vendor surface

- [x] 1.1 Capture the published OpenAPI
      (`https://api.vaquill.ai/external/openapi.json`, 3.1.0); pin the base
      url, bearer auth, and every request schema field for field
- [x] 1.2 Pin the rate card against
      `https://api.vaquill.ai/api/v1/api-credits/pricing` (free,
      unauthenticated, so a repricing is checkable without a key). Read
      2026-12-22, after Vaquill's 2026-12-17 price cut: search 2 (+2 per
      body), body 2, section 1 (+1 body), sections 1 (+1 per body), resolve
      1, related 2, cited-by 2, definitions 2, cross-state 2, changes 1,
      divisions 1, count 1, coverage 0, a citation lookup 1. The 2026-09
      card (search 4, body 6, section 2, sections 2, resolve 2, definitions
      4, cross-state 6) is what the older fixtures' receipts carry
- [x] 1.3 Verify the meter location live: a top-level `creditsConsumed` on
      every billable response; `/coverage` reports it under `meta`
- [x] 1.4 Settle the counting bases by measurement, not by reading the
      price list: `#sections` bills per section RETURNED (1 good + 1 junk id
      = 2), the vendor bills `#resolve` per citation SUBMITTED including
      misses (2 citations, 1 resolved = 4), `#search` + `includeBody` = 4 +
      6 per row with text (2 rows = 16)
- [x] 1.5 Find the refund rule: `cross-state`, `definitions`, `cited-by`,
      `count` and `divisions` each return 200 with `creditsConsumed: 0` when
      the answer is empty. `related` and `changes` bill regardless
- [x] 1.6 Find the empty answers the vendor charges for (2026-09-18): an
      empty `search` page (4), a `body` outside the held editions
      (`available: false`, 6), an empty `changes` page (1), a `resolve`
      citation that does not resolve (2). The receipt bills the first
      three; `resolve` bills its resolved count. Recorded as
      `search-empty-ok`, `body-unavailable-ok`, `changes-empty-ok` and
      `resolve-partial-ok`; `resolve-ok` and a non-empty `changes-ok`
      (26 U.S.C. 1) carry the rate-table rows

## 2. Provider

- [x] 2.1 `provider.ts`: bearer auth, `/api/v1` baseUrl, 60 s timeouts,
      credit pool `default`, vendor-meter `usage.consolidate` (top-level or
      `meta.creditsConsumed`); no lifecycle,
      no `output.fromError` (Vaquill's `{detail}` needs no normalizing)
- [x] 2.2 `schema/common.ts`: the fragments two or more endpoints share:
      `zActIdPathParams`, `ACT_ID_SHAPE`, `oneOrMany`, `zCorpusType`,
      `zScopeState`, `zJurisdictionState`, `zActStatus`, `scopeFields`

## 3. Endpoints (13)

- [x] 3.1 `search`: mirror + composite (answered-page search line + per-body
      line) + estimate/evidence
- [x] 3.2 `sections`: mirror + composite (per section returned + per body
      + per resolved citation lookup)
- [x] 3.3 `resolve`: mirror + PER_UNIT per citation RESOLVED + own
      consolidate that always declines the vendor's claim (0 when the
      receipt is 0 or absent)
- [x] 3.4 `count`: mirror + answered count
- [x] 3.5 `divisions`: mirror + answered count
- [x] 3.6 `coverage`: optional `state` and `include`, FREE
- [x] 3.7 `section`: call + `include=body` line + lookup;
      `section-changes`: charged call + lookup; `section-body`,
      `section-related`: answered call + lookup
- [x] 3.8 `section-cited-by`, `section-definitions`, `section-cross-state`:
      answered call + lookup

## 4. Fixtures + tests

- [x] 4.1 Record every chain against the live API via `deno task record`
- [x] 4.2 Consolidate to provider-level chains (43 by 2026-12-22), each with
      a `description`; `{{request.url}}` where the compiled url is the
      issued one, literal urls where a path param is substituted
- [x] 4.3 Per-endpoint replay tests, 13 of 13: happy, provider error,
      schema gate with an accepted twin proven through the pure estimate,
      and a live test gated on `VAQUILL_API_KEY`
- [x] 4.4 Provider-level `provider.test.ts`: the literal rate table against
      every compiled endpoint, the refunded and charged empty answers, the
      add-ons, the resolver count, a 0 or missing receipt billing nothing on
      every endpoint, the
      `ACT_ID_SHAPE` copies, fn provenance, and the US-only url guard
- [x] 4.5 `deno task test:live` green against a real key (60 passed)

## 5. Wiring + verification

- [x] 5.1 `connectors/categories.ts`: add the `legal-research` leaf
- [x] 5.2 Verify: fmt · lint · check · test (755 passed, 0 failed) ·
      double-compile `--force --frozen-meta` byte-identical ·
      `version:check` clean · catalog smoke

## 6. Notes for review

- [x] 6.1 Every evidence counts nothing unless the receipt is above 0, and
      the endpoints whose answer can come back empty count the answer
      rather than a flat call, so the derived fold follows Vaquill's refund
      rule. The receipt is the bill
      everywhere but `resolve`; `provider.test.ts` pins the refunds
      (REFUNDED) and the charged empty answers (CHARGED_EMPTY), and the
      provenance test names the resolvers as the only endpoints that carry
      their own `consolidate`
- [x] 6.2 Seven pre-existing files in the repo fail `deno fmt --check` on
      deno 2.7.14 (minimax, opoint, surf, a workflow). None are touched by
      this change and none were reformatted

## 7. Align with prod (2026-12-22)

- [x] 7.1 Reprice to Vaquill's 2026-12-22 card (task 1.2); bill the receipt
      on every endpoint but `resolve`, as monid-services prod does
      (!1169, !1379), so charged empty answers are no longer absorbed
- [x] 7.2 Add the citation `lookup` line, `#section` `include=body` and
      `full`, `#cited-by` `offset`, `#coverage` `state` and `include`, and
      the prod input vocabularies (39 corpora, 214 sources, 176 fields);
      strict objects throughout
- [x] 7.3 Add the live recordings (2026-12-13, from the prod port) the new
      rules hinge on, with no new calls to Vaquill:
      `search-filtered-empty-ok`, `body-no-text-ok`, `related-empty-ok`,
      `section-citation-ok`, `section-with-body-ok`,
      `cross-state-citation-empty-ok`
- [x] 7.4 Bill nothing when the receipt is 0 or absent, on every endpoint
      (prod: zero units bill $0): every evidence reads the receipt, and the
      flat lines of `section`, `section-changes` and the case-law
      endpoints become receipt-gated units
- [ ] 7.5 Not portable here: prod's workspace-only gating and per-workspace
      rate limits, and the `bodyUnits` output stamp prod's tiered selector
      reads
