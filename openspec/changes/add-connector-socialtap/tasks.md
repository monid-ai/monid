# Tasks: add-connector-socialtap

## 1. Read the vendor surface

- [x] 1.1 Read the published OpenAPI (`https://socialtap.dev/openapi.json`,
      2026-12-08): host `https://socialtap.dev`, `x-api-key` header (a
      bearer token also works; not used), every endpoint a GET with query
      parameters, one envelope `{data, meta}` plus `page` on lists
- [x] 1.2 Read the credits guide and each endpoint's reference page
      (2026-12-08): the 35 endpoints cost 1 credit per call or per page;
      the transcripts' speech-to-text and `fill=true` cost more; failed
      requests are free; the meter is `meta.credits_charged` on every 2xx
      body
- [x] 1.3 Read the error codes list (`https://socialtap.dev/docs/errors/`):
      `rate_limited` (429) and `overloaded` (503) carry
      `details.retry_after`; `upstream_error` (502) and `upstream_blocked`
      (503) are retryable with backoff; every error body has `charged`
      false
- [x] 1.4 Open each `docsUrl` and the `homepageUrl`: all answer 200 with no
      redirect (`/docs/reference/<platform>/<name>/`, hyphens, not
      underscores: the underscore form redirects)

## 2. Provider and endpoints

- [x] 2.1 `connectors/socialtap/provider.ts`: meta, the seven provider
      notes, `presets.auth.header("x-api-key")`, base URL, 60 s / 60 s,
      the `default` pool, the `consolidate` that plucks
      `meta.credits_charged` and drops `meta.credits_remaining`
- [x] 2.2 `connectors/socialtap/schema/common.ts`: `zCommonShape`
      (`max_age`, `max_credits`, `fields`) and `listShape(max)` (`limit`,
      `cursor`, `where`), with the reason the analysis add-ons are left out
- [x] 2.3 35 endpoints, each a `PER_CALL` 1-credit GET with its strict
      query mirror, its platform's category leaf, its reference `docsUrl`,
      and the vendor's own notes; the three transcripts at 300 s
- [x] 2.4 The `threads` leaf in `connectors/categories.ts`

## 3. Fixtures

- [x] 3.1 `deno task record` one success per endpoint against the live API
      (2026-12-08), moved to provider-level chains under
      `connectors/socialtap/fixtures/`, each with a `description`
- [x] 3.2 Public inputs only (NASA, National Geographic, r/golang, Katz's
      Delicatessen, and the vendor's own canary posts); arrays capped at
      two items by the recorder; `meta.credits_remaining` replaced with
      1000; no request header recorded, so no key in any fixture (checked
      by search for the key's prefix)
- [x] 3.3 Edge chains, recorded: a speech-to-text transcript
      (`instagram/transcript`, `meta.source` asr, charged 4), an empty page
      with `has_more` true (`reddit/subreddit_posts`, sort popular since
      2026-11-01), a 404 `not_found`, a 400 `invalid_input`
- [x] 3.4 A cached answer, recorded (`youtube/profile` with `max_age`:
      `is_cached` true, charged 0): the zero claim prunes and the flat
      price settles
- [x] 3.5 One synthetic chain: a 429 `rate_limited` with
      `details.retry_after`, shaped after the error codes list

## 4. Tests

- [x] 4.1 `provider.test.ts`, table-driven over the 35 ids: the literal rate
      table equals the compiled ids; one host, one header, GET, no hooks
      but `consolidate`; categories and `docsUrl` per platform; one
      `consolidate` key; synthesized quantities
- [x] 4.2 Every endpoint replays its recorded success: usage equals the
      recorded `credits_charged`, the output equals the body without the
      two meter fields, the estimate is 1
- [x] 4.3 The edge chains: the meter above the base price (with
      `mismatch.derived`), the cached answer, the empty page, three
      zero-billed errors with the body untouched
- [x] 4.4 Gates with passing near twins: required `handle`, unknown
      parameter, `limit` 0 / 16, `max_credits` 0, `max_age` -1, `analysis`,
      `cursor` on a single read, a boolean `fill`, a `body`
- [x] 4.5 Red drills, each seen red and restored: `amount` 1 to 2 on one
      endpoint (rate table and replay fail); the `credits_remaining` path
      misspelled in `consolidate` (the output comparisons fail)
- [x] 4.6 One live test per endpoint, gated on
      `SOCIALTAP_CREDENTIALS_API_KEY`: not a provider error, usage at least
      the base price (exactly it where the price cannot vary), the meter
      fields gone from the output

## 5. Wiring and verification

- [x] 5.1 Only the 35 `socialtap#` lines are added to
      `connectors/ids.lock.json`. `deno task ids:check` still reports the
      drift main already has (new ids of other connectors, and 7 locked
      ids since renamed) and no `socialtap#` id
- [x] 5.2 `deno task fmt` on this change's files, `lint`, `check`, `test`,
      `test:live` with a key, double compile byte-identical,
      `version:check` clean (no bump). 2026-12-08 on deno 2.9.8: `test`
      1549 passed / 0 failed / 287 ignored; `test:live` 1584 passed / 0
      failed / 252 ignored, all 35 socialtap live tests among the passed
- [x] 5.3 Changes outside `connectors/socialtap/`, the lock, the one leaf
      and this directory: none

## 6. Follow-ups

- [ ] 6.1 Hosted side: a broker rate card row for the `default` pool; the
      credential variable (`SOCIALTAP_API_KEY`)
- [ ] 6.2 Candidates for later changes: the analysis add-ons (a
      `COMPOSITE` model, or a per-page line), more endpoints per platform
      (replies, hashtags, downloads, the Google Ads Transparency Center),
      and the other 26 platforms
