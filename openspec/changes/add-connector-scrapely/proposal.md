# Proposal: add-connector-scrapely

## Why

Scrapely (scrapely.co) is a pay-as-you-go X (Twitter) data API. The catalog
already reaches X through Apify actors (tweet scraper, follower scraper), but
Scrapely adds capabilities none of them cover: follower lists filtered to
VERIFIED followers only, a searchable 60M-profile people database with free
match counts, X handle → company website, and X handle → verified work email —
alongside keyword post search in X's own search syntax. One API key, one base
URL, JSON over HTTP, a published OpenAPI (`https://scrapely.co/openapi.yaml`),
and a `charged_usd` meter on every data-balance response — nothing that needs a
new engine capability.

## What Changes

- **connectors/scrapely** — 7 endpoints against
  `https://app.scrapely.co/api/v1`, `X-API-Key` auth:
  - `scrapely#search/posts` (`POST /search/posts`): one page of up to 20 posts
    per call, Top or Latest, with authors. PER_UNIT RESULT at $0.00015;
    estimate is the page ceiling (20) because the request has no limiting
    knob; empty and failed searches are free.
  - `scrapely#people/search` (`POST /people/search`): PER_UNIT RESULT at
    $0.001 per person returned. The body binds a union: a free
    `count_only: true` branch, or a billed branch with `limit` REQUIRED.
  - `scrapely#enrich/website` (`POST /enrich/website`, 1-10 handles):
    PER_UNIT RESULT at $0.01 per domain found; misses are free. Estimate is
    the distinct handle count.
  - `scrapely#enrich/email` (`POST /enrich/email`): PER_UNIT RESULT at $0.05
    per email returned as `valid` or `catchall` (repriced 2026-12-15 onto the
    data balance); nothing found, `unverified`, or a repeat of an already-paid
    handle (`charged_usd: 0`) is free.
  - `scrapely#lists` (`POST /lists`): followers / following /
    verified_followers of a handle, PER_UNIT RESULT at $0.00001 per user,
    `max_users` REQUIRED. Async lifecycle (start + poll + stop), settling on
    the job's `users_count` and `list.charged_usd` with the first page of
    users. There is no cancel route upstream, so `stop` cancels nothing: it
    settles a job that already finished (a failed job that charged users
    included) and returns UNRESOLVED for one still running or unreadable (it
    keeps charging up to `max_users`), so the host reconciles instead of
    settling zero. For the same reason the poll never settles on an
    unreadable status read (any non-2xx): it keeps the run alive until a
    read succeeds or the run budget ends in that UNRESOLVED stop.
  - `scrapely#lists/{list_id}` and `scrapely#lists/{list_id}/users`: the
    vendor's own FREE readers for job status and user pages.
- **One credit pool.** `default` is the prepaid data balance in US dollars;
  every endpoint's price is published in dollars. (Legacy workspaces that
  still hold Scrapely enrichment credits spend one on an email first; an
  operator workspace holds none, so that path is not modeled.)
- **Provider consolidate** plucks the top-level `charged_usd` claim (people
  search, post search, website batch, email) and strips
  `balance_usd` (the operator's balance) — the contextdev posture. The list
  job reads its nested `list.charged_usd` on the endpoint.
- **Provider `output.fromError`** normalizes `{error, message?}`, drops
  `balance_usd` (the operator balance) from `raw`, and removes the balance
  amount from the message text ("Your data balance ($0.01) ...").
- Fixtures: 13 provider-level shared chains, recorded live on 2026-12-14
  through the Scrapely CLI (no key in env or files), hand-minimized and
  PII-scrubbed. Three are `synthetic-`: the generic 402 (the OpenAPI
  example), the email finder's new 402, and the email success chain,
  hand-updated to the 2026-12-15 response shape (`charged_usd`,
  `charged_credits`) until a repriced response is recorded.

## Capabilities

- `scrapely-connector`.

## Non-goals

- `GET /search/posts` and `GET /enrich/website` (the query-string / single-
  handle twins of the exposed POSTs), `POST /lists/{id}/resume`, `GET /lists`.
- Profile lookup (`/enrich/profile`, `/enrich/twitter`), listeners, the data
  wallet, and every DM / campaign / account / CRM route — seat-based outreach
  tooling, not data.

## Impact

New connector tree only. No schema / engine / compiler change, no new `Unit`,
preset, hook or category leaf (`twitter`, `people-enrichment`,
`company-enrichment` exist). `ENGINE_VERSION` unchanged.
