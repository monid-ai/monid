# Proposal: add-connector-noise

## Why

[Noise](https://bringnoise.com) runs a public read API over podcast
transcripts and podcast metadata (https://api.bringnoise.com, described by
the OpenAPI 3.1 spec at https://bringnoise.com/openapi.json). It lets an
agent search what was said on thousands of podcast episodes
(machine-written, speaker-labelled, timed transcripts), find who spoke,
follow topics and rising trends, and read shows, episodes, hosts and
guests. Transcript hits and topic and trend moments link to the second
they start on bringnoise.com and carry a cite line to quote; shows and
episodes link to their page. Submitted by the vendor: the author is a
Noise co-founder.
Nothing in the catalog serves podcasts today; this adds the `podcasts`
category.

## What Changes

- **connectors/noise** — provider (no auth: a no-op `auth.inject` with an
  empty, non-strict credential shape, design D1; `https://api.bringnoise.com`
  base URL; `Accept: application/json`; provider-level `FREE` model, the
  tinyfish posture) + 14 synchronous GET endpoints, the REST twins of
  Noise's own MCP tools:
  - `v1/transcripts/search` (search_transcripts)
  - `v1/transcripts/speakers` (the names search's `speaker` filter takes)
  - `v1/transcripts/episodes/{id}` (get_transcript; get_episode_summary is
    `limit=1&index=1`)
  - `v1/transcripts/summary` (get_catalog_summary)
  - `v1/shows/lookup`
  - `v1/shows/{slug}` (get_show, list_episodes)
  - `v1/episodes/{id}` (get_episode)
  - `v1/discover/shows/{id}/similar` (find_similar_shows)
  - `v1/people` (search_people)
  - `v1/people/p/{slug}` (get_person)
  - `v1/topics`, `v1/topics/{slug}` (list_topics, get_topic)
  - `v1/trends`, `v1/trends/{slug}` (list_trends, get_trend)

  The vendor envelope `{success, data, message, error}` passes through
  untouched (no meter to strip), with one exception: `shows/{slug}` and
  `episodes/{id}` answer in the spec's `World` schema, Noise's web-app
  state. One shared endpoint-level `output.fromResponse` (the channel3
  strip construct) keeps the envelope, `data.shows` and `data.episodes`,
  and drops the per-listener fields on them (a show's `topFans`; an
  episode's `ratings`, `favoriteIds`, `shoutoutIds`, `used`, `suggested`).
  These fields are documented; Noise, as the vendor, does not mean to
  publish them on a public read (design D3). Errors are
  real HTTP statuses (400, 404, 429) with `{success: false, message,
  error}`, Noise's own words about the call; there is no operator account
  behind them, so no `fromError`.
- **Shared schema** — `schema/common.ts` holds the fragments two or more
  endpoints use (show id or slug, episode id, host/guest role, and
  `zNoQuery` for the path-only and parameterless GETs, as channel3 does, so
  a stray query parameter is `INVALID_INPUT`). Every query and path object
  is `.strict()`. `transcripts/search` requires `q` at
  the binding (Noise answers 400 without it; its spec marks it optional),
  and its `q` needs two non-space characters, since Noise trims it before
  its own length check.
- **Fixtures** — one recorded happy chain per endpoint, and a recorded
  error chain for each endpoint Noise can reject once the gate passes
  (404 on the six lookups and on search), all with `deno task record` on
  2026-12-18; plus one recorded 429, the speaker lookup's own error and
  the stand-in for the six endpoints that have no gate-valid input Noise
  rejects, as provider-level shared chains bound with `{{request.url}}`
  (bare, and with the recorded `?q=huber`) and, for the episode
  transcript's path id, `{{request.origin}}`. Where that 429 is bound to a
  request it was not recorded from, the file carries the `synthetic-`
  prefix. The transcript and speaker lookup happy chains are
  provider-level shared chains too.
- **connectors/categories.ts** — the `podcasts` leaf (same id and wording
  as the open PR #269, so the two cannot disagree).
- **ids.lock.json** — the 14 new ids.
- **openspec/changes/add-connector-noise** — this proposal, spec, tasks and
  a `design.md`: keyless auth (D1, which no merged connector uses), the
  shared rate limit (D2) and the show/episode strip (D3).

## Capabilities

- `noise-connector`.

## Non-goals

- `/v1/explore` (list_shows): it answers in the app's full `World` shape,
  of which a show search needs little; `v1/shows/lookup` finds a show by
  name.
- `/v1/transcripts/index`, `/v1/topics/for`, `/v1/discover/*` other than
  similar shows, `/v1/showpage/{show}`, `/v1/guests`: lookups the 14
  already cover, or page plumbing.
- Listener profiles (`/v1/people/{handle}`), fan votes (`/v1/campaigns/*`),
  short links and the blog: not podcast data.
- `sources` and `rerank` on search: for a show's own team and Noise staff,
  ignored for everyone else.
- Noise's MCP server (`/mcp`): same calls, served here over REST.
- Signed-in routes (voting, following): writes, out of scope.

## Impact

New connector tree and one category leaf; no schema/engine/compiler
changes — version stays.
