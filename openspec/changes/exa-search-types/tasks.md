# Tasks: exa-search-types

## 1. exa#search

- [x] 1.1 schema/inputs.ts: `type` enum gains `lite`
- [x] 1.2 endpoint.ts: per-type PER_UNIT cells + `additional_result` +
      `summary`; estimate and evidence select the cell from the bound
      `type` (default `auto`)
- [x] 1.3 meta: summary, description and a lite-limits note
- [x] 1.4 search timeout: 60 s request / 70 s run for deep types
      (deep-reasoning takes up to about 40 s); provider defaults remain
      unchanged

## 2. New endpoints

- [x] 2.1 search-lite: `endpoint: "/search/lite"`, wire `POST /search`,
      lite parameter subset, `toRequest` merges `type: "lite"`; PER_CALL
      $0.004 flat, binding cap of 10 results, synthesized estimate/evidence
- [x] 2.2 search-deep: `endpoint: "/search/deep"`, wire `POST /search`,
      `type` ∈ deep-lite/deep (default deep), 60 s budget, binding cap of
      10 results and strict contents without summary; PER_CALL $0.012 flat,
      synthesized estimate/evidence
- [x] 2.3 Lite and Deep compiled result descriptions advertise 1-10

## 3. Fixtures + tests

- [x] 3.1 Recorded happy + 401 for both new endpoints (2026-11-02),
      `requestTags`/`effectiveFilters` removed
- [x] 3.2 exa#search: happy/live evidence moves to `standard_search`;
      estimate per type; extra results + summaries ($0.018 case)
- [x] 3.3 search-lite: identity + advertised schema, happy (claim =
      fold), 401, flat estimate, 11-result and unsupported-field rejection
      with passing near-twins,
      live (finite nonnegative usage, receipt removed, no mismatch)
- [x] 3.4 search-deep: happy with `output.content`/`grounding`, 401,
      deep-reasoning/11-result/summary rejection with passing near-twins,
      flat estimate, live deep search
- [x] 3.5 Compiled-doc tests: Lite/Deep result maximum and description,
      search timeouts

## 4. Maintainer review (2026-12-16)

- [x] 4.1 search-deep: strip only the top-level `stream` (`pluck`, as
      #214 did for exa#search); wire-body test: default `type: "deep"`,
      top-level `stream` stripped, `outputSchema` kept
- [x] 4.2 search-lite: wire-body test (`type: "lite"`); Snapshot
      (`contents.snapshotAsOf`, no `costDollars` receipt, price
      unconfirmed) and HIPAA mode (`compliance`, 403 `FEATURE_DISABLED` on
      our account) dropped at the binding; the snapshot note removed
- [x] 4.3 Timeouts 60 s request / 70 s run on exa#search and
      exa#search/deep
- [x] 4.4 exa#search description leads with lite, auto and deep; instant,
      fast, neural and deep-reasoning described as older types

## 5. Wiring

- [x] 5.1 ids.lock.json: `exa#search/deep`, `exa#search/lite`
- [x] 5.2 Verify: fmt · lint · check · test · test:live (exa) ·
      double-compile · version:check · ids:check · engine:run smoke

## 6. Maintainer review (2026-12-17)

- [x] 6.1 Shared search body: `category` gains `publication` (Exa's
      scholarly publication index); `research paper` stays for
      compatibility; passing cases on exa#search, Lite and Deep
- [x] 6.2 exa#search lite note lists the parameters lite accepts and
      points other requests to `auto`; a test holds the list to the
      compiled exa#search/lite body (superseded by 7.2)
- [x] 6.3 exa#search settle test: synthetic replay (instant, 12
      requested, 11 returned, 3 with a summary, no `costDollars`) pins
      usage at $0.008

## 7. Maintainer review, second round (2026-12-17)

- [x] 7.1 `scripts/lib.ts` `findEndpointDir`: a def that pins its
      `endpoint` is identified by that field alone, never by its
      `request.path` (as `shared/compiler/compile.ts` derives identity), so
      exa#search no longer resolves to `search-lite` or `search-deep`
      depending on directory order; the matcher reads the values, so a
      wrapped `endpoint:` value is found too; a test feeds the exa and
      keenable sibling defs in both orders
- [x] 7.2 exa#search lite note names the eight exposed parameters lite
      rejects, sends `additionalQueries` to `deep-lite` or `deep` and the
      rest to `auto`, and no longer claims every other parameter is
      rejected; the test holds the list to Exa's documented lite contract
      and the exposed body
- [x] 7.3 `DEVELOPMENT.md` worked example describes the type-selected
      base, extra results and summaries instead of a flat `call`
