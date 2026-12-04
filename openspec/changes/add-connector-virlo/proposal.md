# Proposal: add-connector-virlo

## Why

Virlo (virlo.ai) is short-form video intelligence for TikTok, YouTube
Shorts and Instagram Reels. Its public REST API (`https://api.virlo.ai/v1`,
docs at https://dev.virlo.ai/docs) answers what the catalog has no
endpoint for today: which short-form videos are working on a topic, ranked
by how far each outperformed its creator's following (Virality Score), what
people are talking about today by region, which video formats creators are
copying, which opening hooks work, which sounds are trending, and how a
hashtag is doing.

Mechanically it is an easy fit: one host, one `Authorization: Bearer`
key, seven synchronous calls, one pool of credits at $0.01 each. Nothing
here needs a new engine capability, so the change carries no `design.md`.

## What Changes

- **connectors/virlo** — 7 synchronous endpoints against
  `https://api.virlo.ai`, `presets.auth.bearer()`, 60 s request / 75 s run,
  one pool of Virlo credits.
  - 1 POST: `/v1/search/videos`.
  - 6 GET: `/v1/topic-trends/today`, `/v1/content-trends`,
    `/v1/hooks/search`, `/v1/sounds/trending`, `/v1/videos/digest`,
    `/v1/hashtags/{hashtag}/performance`.
- **Identities are the vendor's paths** (`virlo#v1/search/videos`, ...).
- **Inputs mirror the vendor OpenAPI** (https://api.virlo.ai/openapi.json,
  read 2026-12-04), every object strict: the vendor itself rejects unknown
  parameters with a 400.
- **Billing** (https://dev.virlo.ai/docs/credits, read 2026-12-04):

  | Endpoint | Model | Credits |
  | - | - | - |
  | `v1/search/videos` | PER_UNIT, one page | 5 per page with results; an empty page is free |
  | `v1/topic-trends/today` | PER_CALL | 25 |
  | `v1/content-trends` | PER_CALL | 25 |
  | `v1/hooks/search` | PER_CALL | 25 |
  | `v1/sounds/trending` | PER_CALL | 25 |
  | `v1/videos/digest` | PER_CALL | 25 |
  | `v1/hashtags/{hashtag}/performance` | PER_CALL | 5 |

  Virlo states each successful call's charge in the `X-Credits-Used`
  (credits) and `X-Cost` (dollars) response headers; bodies carry no
  meter, so there is no `consolidate` and the derived fold is the bill.
  The live recordings matched the table to the credit (135 credits for the
  nine recordings; the empty search page and the 400 were not charged).
- **Output** is the vendor body unchanged, always `{ "data": ... }`.

## Non-goals

- Everything that reads or writes per-account state on the one shared
  vendor key: research agents (`/v1/agents`), tracking, webhooks, the
  `my_research` and `agent` search scopes, balance and top-up routes. The
  search binding always sends `scope: "virlo_library"`.
- Background lookups (`/v1/satellite/*`): they answer with a job id and
  need the async run protocol; a later change.
- Live per-post reads (`/v1/raw/*`).
