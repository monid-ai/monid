# Tasks: add-connector-fiber

## 1. Decisions

- [x] 1.1 Pool = Fiber credits. Amounts = Fiber's platform-default card;
      the `chargeInfo.creditsCharged` receipt is the claim (D27).
- [x] 1.2 First cut is the simple, synchronous, single-entity surfaces.
      People and company search wait for their own change (proposal
      non-goals).

## 2. Provider

- [x] 2.1 `schema/common.ts`: `zGetDetailedEducation`,
      `zGetDetailedWorkExperience`, `zValue`, `zLooseValue`,
      `zCompanyIdentifier`, `zLocation`
- [x] 2.2 `provider.ts`: meta + 3 notes, `x-api-key` header preset, the
      v1 host, 120 s timeouts, the credits pool, the `chargeInfo`
      consolidate (pluck + claim), `fromError` for `{message}`

## 3. Endpoints (6)

- [x] 3.1 `linkedin-live-fetch/profile/single`: PER_CALL 2
- [x] 3.2 `linkedin-live-fetch/company/single`: PER_CALL 2
- [x] 3.3 `email-to-person/single`: PER_UNIT·RESULT 2, 0 or 1 on
      `output.data`
- [x] 3.4 `contact-details/lite`: COMPOSITE `email` 1 + `phone` 2, with
      `enrichmentType` defaults at the binding
- [x] 3.5 `kitchen-sink/company`: PER_UNIT·RESULT 2, `numCompanies`
      default 1 at the binding
- [x] 3.6 `kitchen-sink/person`: COMPOSITE `lookup` 2 + `live_fetch` 2,
      `numProfiles` / `liveFetch` defaults at the binding

## 4. Verify

- [x] 4.1 `compiler:compile`: 6 docs, no input field without a
      description
- [x] 4.2 `provider.test.ts`: a literal rate table whose key set equals
      the ids. Every happy run settles its row and strips `chargeInfo`.
      Provenance: one inject, one consolidate, one fromError.
- [x] 4.3 Six `endpoint.test.ts` files: misses, provider errors (401,
      402, 404, 410, 429), estimates, input gates, the claim-wins
      mismatch, and live runs gated on `FIBER_API_KEY`
- [x] 4.4 Red once: a receipt of 3 against a card of 4 fails the
      rate-table row with `mismatch`
- [x] 4.5 Six ids added to `connectors/ids.lock.json`

## 5. Monid review (MON-1113, 2026-12-18)

The proposal's "Monid review" section gives each reason. Folders keep
Fiber's names; only ids change.

- [x] 5.1 Merge `origin/main` into the branch (179 commits behind at
      `d88749f`). Resolve `connectors/ids.lock.json` by keeping main's
      list plus the fiber ids. Verify before any other edit:
      `deno task check` and `deno task test` pass.
- [x] 5.2 Ids: every `endpoint.ts` declares `endpoint`
      (`/person/live-profile`, `/company/live-profile`,
      `/person/by-email`, `/person/contact-lite`, `/person/match`,
      `/company/match`); every description that names another fiber
      endpoint uses the new id. Verify: `deno task ids:check --update`
      leaves exactly the six new fiber ids in the lock, then
      `deno task ids:check` passes.
- [x] 5.3 Inputs: each binding's body is `.strict()` at the top level
      (schema mirrors stay faithful); `contact-details-lite/endpoint.ts`
      narrows `patience` to MINIMUM, LOW, MEDIUM at the binding;
      `kitchen-sink-person/schema/inputs.ts` adds the
      `crunchbaseSlug` arm to `profileIdentifier`; company match drops
      its `numCompanies` default (it no longer selects a billed
      quantity) and its description says one search is billed however
      many companies come back. Verify: the compiled input schema of
      every fiber doc has `additionalProperties: false` at the top level
      (`.strict()` survives `.extend()`).
- [x] 5.4 Live lookups: one `lifecycle.start`, byte-identical on
      `linkedin-live-fetch-profile/endpoint.ts` and
      `linkedin-live-fetch-company/endpoint.ts` so it interns once. It
      calls `utils.request()`; a 404 whose `message` matches
      `/^The requested (?:profile|company) was not found/i` completes
      as `{kind: "COMPLETED", httpStatus: 200, providerHttpStatus: 404,
      output: {output: {found: false, message}}}`; any other non-2xx
      completes with Fiber's status (a 404 also logs a warning); a 2xx
      with a found profile or a `company` object gets
      `output.servedFromCache` from the receipt. Model `PER_UNIT`·
      `RESULT` 2 credits, estimate 1, evidence 1 per answer.
- [x] 5.5 Counts: every evidence fn returns zero counts when
      `$.chargeInfo.method` is `free` or `credits-refunded` or
      `$.chargeInfo.creditsCharged` is 0; company match is `PER_UNIT`·
      `RESULT` 2 credits, evidence 1 when `output.data` is non-empty,
      estimate 1; person match caps `lookup` (and `live_fetch`) at
      `numProfiles`; lite reveal counts only requested kinds with a
      non-empty `emailAddress` / `phoneNumber`.
- [x] 5.6 Provider (`provider.ts`): `output.fromError` returns
      `{message, error?}` (no `raw`), rewrites Fiber's routing 404
      message to `Upstream route not found`, and turns account errors
      (`outOfCreditsAlert` present, or a message naming the API key or
      saying the account lacks credits: insufficient / out of / not
      enough credits, top up) into `{code: "provider_unavailable", message:
      "Service temporarily unavailable. Retry later."}`; a provider
      `output.fromResponse` plucks the top-level `advice` and omits every
      `custom_data`; meta description and notes drop "a miss costs
      nothing", the `advice` pass-through note, and any note about what
      Fiber bills Monid.
- [x] 5.7 Endpoint copy: live lookups say a profile or company that does
      not exist answers `found: false` and is charged like a found one;
      reverse lookup says a rejected address is free and carries
      Fiber's reason: a disposable domain answers 200 with an empty
      `data` and a `rejection`, an address Fiber cannot resolve (a junk
      username) answers HTTP 404;
      lite reveal lists the three `patience` levels; company match says
      one search is charged. Every input a description offers is
      accepted by its schema.
- [x] 5.8 Tests (`provider.test.ts`, six `endpoint.test.ts`): rate table
      keyed by the new ids; one inject, one consolidate, one fromError,
      one fromResponse, and one shared `lifecycle.start` entry; each
      spec scenario of this change (body `apiKey` and `patience: "HIGH"`
      rejected; `crunchbaseSlug` accepted; profile and company
      not-found 404 billed 2; routing 404 neutral and zero; a free
      receipt zero on all six; six companies count 1; person rows capped
      at `numProfiles`; an unrequested contact kind counts 0; 402 with
      `outOfCreditsAlert` neutral and without balance or URL; 410 and
      "cannot be resolved" 404 keep Fiber's message; `advice` and
      nested `custom_data` removed; `servedFromCache` true and false).
- [x] 5.9 Paid, on the owner's approval of the budget: with Monid's
      Fiber key (`FIBER_API_KEY`), `deno task record` one happy and one
      miss chain per endpoint (live profile hit and not-found, live
      company hit and not-found, reverse lookup hit and miss, lite reveal
      all three kinds and a missing profile, company match one row and
      none, person match one row, one row with `liveFetch`, and none)
      and replace the matching `synthetic-*` files; then
      `deno task test:live connectors/fiber/`. Read Fiber's free
      `get-org-credits` before and after; stop at 50 credits.
- [x] 5.10 Verify: `deno task check`, `deno task test`,
      `deno task ids:check`, `deno task compiler:compile`,
      `bash scripts/test-ci.sh`, and
      `openspec validate add-connector-fiber --strict` pass; no CJK
      characters in the diff.

## 6. Hand-off

- [x] 6.1 On the owner's word, after Fiber is live on Monid's hosted API
      (monid-services !1294 merged and the prod switch done): commit as
      KittyKim1106 (GitHub noreply address), push to
      `prayant-fiber/monid` `feat/add-fiber-connector` over SSH (the PR
      allows maintainer edits), refresh the PR description, and post
      one review comment that explains each change (English drafts
      first). Done 2026-12-21: cfb5256 pushed, description refreshed,
      comment posted; CI green.

## 7. Follow-ups (not in this change)

- [x] 7.1 With a Fiber key: `deno task record` the happy and miss chains
      and replace the `synthetic-*` files. Moved into 5.9.
- [x] 7.2 Live fetch of a profile or company LinkedIn no longer serves:
      Fiber answers 404 AND bills 2 credits, but the engine zero-bills
      every non-2xx. Resolved in 5.4: the miss is billed as a lookup.
- [ ] 7.3 People search and company search (per result, plus an
      optional count credit) with a mirrored filter object
- [ ] 7.4 Re-pin amounts if Fiber sets custom per-operation pricing on
      the Monid account (`get-org-credits` returns
      `creditsPerOperation`)

## 8. Review round 2 (PR #278, 2026-12-21)

The proposal's "Review round 2" items give each reason.

- [x] 8.1 Live miss keeps the receipt: the shared `lifecycle.start`
      (still byte-identical on both live endpoints) adds the 404's
      `chargeInfo` to the completed output when it is an object. Verify:
      a not-found 404 with `{method: "free", creditsCharged: 0}` settles
      `{credits: {}, evidence: {RESULT: 0}}` and its output has no
      `chargeInfo`; with `{method: "charged-now", creditsCharged: 2}` it
      settles `{credits: {default: 2}, evidence: {RESULT: 1}}`; the
      recorded not-found (no receipt) still settles 2; the provenance
      test still finds one `lifecycle.start` entry.
- [x] 8.2 Copy: both live-lookup descriptions explain `isCached404`
      (LinkedIn no longer has it; Fiber's saved copy, may be out of
      date).
- [x] 8.3 Tests: a helper in `connectors/fiber/test-data.ts` (the
      openai precedent) returns the recorded body without `chargeInfo`,
      `advice` and every `custom_data`; every happy test in the six
      `endpoint.test.ts` deep-equals `result.output` with it (plus
      `servedFromCache: false` on the live lookups).
- [x] 8.4 Fixtures: the two repeated synthetic chains become
      `connectors/fiber/fixtures/synthetic-rate-limited.json` (429,
      replaces `synthetic-provider-error.json` in `kitchen-sink-company`
      and `linkedin-live-fetch-company`) and
      `connectors/fiber/fixtures/synthetic-opted-out.json` (410, replaces
      the copies in `email-to-person` and `kitchen-sink-person`), url
      `{{request.url}}`, no request body (replay matches method and url
      only); the four tests load them through one helper in
      `connectors/fiber/test-data.ts`. Verify: the four tests pass
      unchanged apart from the loader; the four old files are gone; every
      other fixture stays where it is.
- [x] 8.5 Verify: `deno task check`, `deno task test`,
      `deno task ids:check`, `deno task compiler:compile`, lint and
      `fmt --check` on `connectors/fiber`,
      `openspec validate add-connector-fiber --strict`; no CJK characters
      in the diff; no paid call.
