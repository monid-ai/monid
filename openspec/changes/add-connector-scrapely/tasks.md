# Tasks: add-connector-scrapely

## 1. Drill the vendor surface

- [x] 1.1 Capture the published OpenAPI (scrapely.co/openapi.yaml,
      2026-12-14); pin base url, `X-API-Key` auth, the five request schemas,
      the `{error, message?}` error envelope
- [x] 1.2 Verify the meters live: `charged_usd` top-level on people search,
      post search and website batch; absent on `count_only` and on the email
      finder; nested `list.charged_usd` on list jobs
- [x] 1.3 Verify the list job protocol live: 201 `pending` → `running` →
      `completed` | `stopped` | `failed`; users read from
      `/lists/{id}/users`; no cancel route
- [x] 1.4 Confirm list jobs trim to `max_users` exactly and post search pages
      hold at most 20 posts

## 2. Provider

- [x] 2.1 `provider.ts`: `X-API-Key`, baseUrl, timeouts, one pool `default`
      (US dollars), `charged_usd` consolidate stripping
      `balance_usd`, `output.fromError`
- [x] 2.2 `schema/common.ts`: the shared handle fragment

## 3. Endpoints (7)

- [x] 3.1 `search-posts` — PER_UNIT, page-ceiling estimate (20)
- [x] 3.2 `people-search` — PER_UNIT, union binding (free count | required
      `limit`)
- [x] 3.3 `enrich-website` — PER_UNIT per domain found, distinct-handle
      estimate, 125 s request budget
- [x] 3.4 `enrich-email` — PER_UNIT $0.05 on `default`; evidence counts 0
      when the vendor reports `charged_usd: 0` (a zero claim prunes, D27)
- [x] 3.5 `lists` — `max_users` required, start + poll + stop (settle or
      UNRESOLVED; no cancel route), endpoint consolidate on
      `list.charged_usd`
- [x] 3.6 `list-status`, `list-users` — FREE readers

## 4. Fixtures + tests

- [x] 4.1 Record real responses through the Scrapely CLI (smallest caps;
      total spend under $0.02)
- [x] 4.2 Hand-minimize into provider-level shared chains; scrub the email
      address, private followers and replied-to handles; placeholder for
      `balance_usd`
- [x] 4.3 Replay tests per endpoint (happy, free cases, estimates, binding
      gates with passing near-twins) + `provider.test.ts` (pools, lifecycle
      placement, 401, 402); gated live tests for post, people, website and
      email search
- [ ] 4.4 `deno task test:live` against a real key (`SCRAPELY_API_KEY`)

## 5. Reprice follow-up (2026-12-15)

- [x] 5.1 Email finder moved to the data balance at $0.05 (scrapely-final
      62a1c89b); `enrichment` pool dropped
- [x] 5.2 Email success fixture hand-updated to the new shape; email 402
      chain added (synthetic — no live email calls)

## 6. Verify

- [x] 6.1 fmt · lint · check · test · double-compile byte-identity ·
      version:check · catalog smoke · estimate spot-checks
