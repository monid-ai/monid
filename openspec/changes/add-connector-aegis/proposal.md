# Proposal: add-connector-aegis

## Why

AEGIS Events (int-tech.solutions) is a database of structured risk events
extracted from open news sources, mainly Turkey and Europe: crime, armed
conflict and military threats, natural and environmental hazards,
infrastructure and logistics disruptions, and mass and social events such
as protests and strikes. Each event is one English sentence (where, who,
what) with a UTC date, a three-level category, countries, address,
coordinates, an importance score and its source URLs. The catalog has
article search (`news-search`) but no extracted, categorised event data.
Five synchronous REST endpoints, one API key, no new engine capability.

## What Changes

- **connectors/aegis** — 5 endpoints, Bearer auth, 45 s timeouts, base
  URL `https://aegis.int-tech.solutions/api/public/v1`:
  - `aegis#events/search` (`POST /events/search`): meaning query,
    literal keywords and filters (countries, place name, radius around a
    point, date range, category slugs, source domains, minimum importance
    and sources), paged with `next_cursor`. PER_CALL, 1 AEGIS request.
  - `aegis#events/get` (`GET /events/{event_id}`): one event with every
    source. PER_CALL, 1 AEGIS request.
  - `aegis#events/stats` (`POST /events/stats`): counts bucketed by day,
    week, month, category or country, same filters. PER_CALL, 1 AEGIS
    request.
  - `aegis#taxonomy` (`GET /taxonomy`): the category tree. FREE.
  - `aegis#coverage` (`GET /coverage`): countries and dates available.
    FREE.
- **One credit pool** `default` ("AEGIS requests"); no
  `usage.consolidate` (no response carries a receipt).
- **New category leaf** `risk-events` in `connectors/categories.ts`.
- Fixtures: every chain RECORDED with `deno task record` (2026-12-11):
  happy paths with a live key, `provider-error` with an invalid key,
  `not-found` for an unknown event id.

## Capabilities

- `aegis-connector`.

## Non-goals

- The AEGIS facility endpoints (`/facilities/*`): they read the key
  owner's own saved sites, which a shared operator key must not expose.
- The AEGIS MCP server: the catalog calls the REST API it sits on.

## Impact

New connector tree and one category leaf. No schema/engine contract
change — `ENGINE_VERSION` unchanged, no new `Unit`, no new preset, no new
hook.
