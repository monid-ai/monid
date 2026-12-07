# Proposal: add-connector-virlo

## Why

Virlo (virlo.ai) is short-form video intelligence for TikTok, YouTube
Shorts and Instagram Reels. Its public REST API (`https://api.virlo.ai/v1`,
docs at https://dev.virlo.ai/docs) answers what the catalog has no
endpoint for today: which short-form videos and creators are working on a
topic, ranked by how far each outperformed its following (Virality Score),
what people are talking about today by region, which video formats
creators are copying, which opening hooks and sounds are working, how
hashtags are doing, and fresh research on a niche from a plain-language
brief.

Mechanically it is an easy fit: one host, one `Authorization: Bearer`
key, one pool of credits at $0.01 each. Fourteen calls are synchronous;
the research agent is one job on the existing async run protocol
(start, poll, stop). Nothing here needs a new engine capability, so the
change carries no `design.md`.

## What Changes

- **connectors/virlo**: 15 endpoints against `https://api.virlo.ai`,
  `presets.auth.bearer()`, one pool of Virlo credits. Synchronous
  endpoints run 60 s request / 75 s run.
  - 2 POST searches: `/v1/search/videos`, `/v1/search/creators`.
  - 12 GET reads: `/v1/topic-trends/today`, `/v1/topic-trends/emerging`,
    `/v1/content-trends`, `/v1/content-trends/{id}`, `/v1/hooks/search`,
    `/v1/hooks/trending`, `/v1/sounds/trending`, `/v1/sounds/breakout`,
    `/v1/sounds/search`, `/v1/videos/digest`, `/v1/hashtags`,
    `/v1/hashtags/{hashtag}/performance`.
  - 1 async job: `POST /v1/agents`, a one-time research agent. Start
    creates it (always `is_recurring: false`) and parks on its id; poll
    reads `GET /v1/agents/{id}` (free) until `finalized: true`, then
    reads the summary and the 50 most-viewed videos (both free) and
    completes with `{ data: { agent, summary, videos,
    videos_total } }`. 60 s request, 60 min run, 30 s poll.
- **Identities are the vendor's paths** (`virlo#v1/search/videos`, ...).
- **Inputs mirror the vendor OpenAPI** (https://api.virlo.ai/openapi.json,
  read 2026-12-04), every object strict: the vendor itself rejects unknown
  parameters with a 400.
- **Billing** (https://dev.virlo.ai/docs/credits, read 2026-12-04):

  | Endpoint | Model | Credits |
  | - | - | - |
  | `v1/search/videos` | PER_UNIT, one page | 5 per page with results; an empty page is free |
  | `v1/search/creators` | PER_UNIT, one page | 5 per page with results; an empty page is free |
  | `v1/agents` | COMPOSITE | 50 per run, plus 100 with `data_intelligence_enabled` |
  | `v1/topic-trends/today` | PER_CALL | 25 |
  | `v1/topic-trends/emerging` | PER_CALL | 25 |
  | `v1/content-trends` | PER_CALL | 25 |
  | `v1/content-trends/{id}` | PER_CALL | 5 |
  | `v1/hooks/search` | PER_CALL | 25 |
  | `v1/hooks/trending` | PER_CALL | 25 |
  | `v1/sounds/trending` | PER_CALL | 25 |
  | `v1/sounds/breakout` | PER_CALL | 25 |
  | `v1/sounds/search` | PER_CALL | 10 |
  | `v1/videos/digest` | PER_CALL | 25 |
  | `v1/hashtags` | PER_CALL | 5 |
  | `v1/hashtags/{hashtag}/performance` | PER_CALL | 5 |

  Virlo states each successful call's charge in the `X-Credits-Used`
  (credits) and `X-Cost` (dollars) response headers; bodies carry no
  meter, so there is no `consolidate` and the derived fold is the bill.
  The flat rates match Virlo's own pricing table row for row; the
  searches and the agent are priced in Virlo's code, as its docs state.
- **The agent run's edges.** A vendor 4xx at creation is zero-billed
  data. A run whose collection failed settles as a synthesized 500 and
  bills nothing. A status lookup that fails after creation (transient,
  or 401, 403, 404) keeps the run alive rather than settling it at zero,
  because the vendor has already charged. A stop after creation (timeout or cancel) hands back
  what the agent holds so far, marked `partial: true`, and bills the run,
  because the vendor charged at creation; if the agent cannot be read at
  stop, the stop is UNRESOLVED.
- **Output** is the vendor body unchanged, always `{ "data": ... }`;
  the agent job assembles its three free reads under one `data`.

## Non-goals

- Everything that reads or writes per-account state on the one shared
  vendor key: recurring agents and every route that lists, reads, edits
  or deletes an existing agent, tracking, webhooks, the `my_research` and
  `agent` search scopes, balance and top-up routes. Both searches always
  send `scope: "virlo_library"`. Recurring agents would need the
  resource pattern (owner, per-period billing, teardown); a later change
  agreed with Monid.
- Background lookups (`/v1/satellite/*`): a later change.
- Live per-post reads (`/v1/raw/*`).
