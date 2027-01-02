# Design: add-connector-aegis

Decision record for the AEGIS Events connector (new; not a v1 port).
Input schemas mirror the AEGIS public API request models (`SearchRequest`,
`StatsRequest`, `_Filters`), which reject unknown fields. Precedents:
exa (sync POST + body), akta (sync GET), channel3 (`zNoQuery`).

## D1 — The REST surface, on the AEGIS domain

AEGIS serves its key-authenticated API at `/public/v1`; the AEGIS MCP
server is a thin layer over it. The catalog calls the REST API directly,
at `https://aegis.int-tech.solutions/api/public/v1`: the domain's front
door forwards only `/api/*` to the API, which serves the same router
there. Auth is `presets.auth.bearer()` with the default `{apiKey}`
credential (`aegis_live_…` keys).

## D2 — One pool, PER_CALL 1 or FREE, no consolidate

AEGIS plans sell a monthly band of requests. Search, get and stats each
draw one request regardless of page size (an empty result still draws
one); taxonomy and coverage draw none. So one pool `default` ("AEGIS
requests"): the three event endpoints are PER_CALL 1, the two lookups
FREE. No response carries a usage receipt, so there is no vendor claim to
pluck and the derived fold settles (the pdl / keenable posture).
`consumes.amount` is a count; the price per request lives on the broker
card.

## D3 — An invalid key answers 404, not 401

Off the AEGIS MCP gateway the API is hidden: a missing, invalid or
revoked key gets HTTP 404 `{error: {type: "not_found", message: "Not
Found"}}`, the same answer as a path that does not exist. Only a key
granted direct REST access gets past. This is the vendor's choice, not a
connector construct: the 404 is error-as-data with zero usage like any
non-2xx, recorded as each endpoint's `provider-error` chain, and stated
once in the provider `notes` so an agent does not read it as a missing
event.

## D4 — Strict inputs, and no query parameters anywhere

The API rejects unknown body fields (`extra="forbid"`), so the body
mirrors are `.strict()`; vendor single-field bounds stay in the mirror
(ISO-2 country regex, `limit` 1–100, `radius_km` ≤ 50, `group_by` enum,
`z.iso.date` days). No endpoint takes query parameters, and the engine
validates only the input locations a doc declares, so every doc declares
`queryParams: zNoQuery` (channel3 precedent) — a stray parameter is
INVALID_INPUT instead of being forwarded. The filters shared by search
and stats live in `connectors/aegis/schema/filters.ts`.

## D5 — `events/get` pins its identity

The native path carries `{event_id}`, which an endpoint identity cannot,
so the doc authors `endpoint: "/events/get"`. The other four derive
their identity from `request.path`.

## D6 — A new `risk-events` category leaf

`news-search` is article retrieval; these are events extracted and
categorised from articles, with place, date and sources. No existing leaf
fits, so the PR adds `risk-events` ("Security, conflict, hazard, and
disruption events with place, date, and sources.").

## D7 — 45 s timeouts

A meaning query in another language, or a short phrase, is rewritten
into the stored event-sentence shape before ranking (an LLM call), which
can take several seconds on top of the search.

## D8 — Fixtures: all recorded

All chains were recorded on 2026-12-11 with `deno task record` and the
default trim: happy paths for the five endpoints with a live key (arrays
trimmed to two items), `not-found` for an unknown event id, and
`provider-error` for each endpoint with an invalid key (D3). Headers are
never captured; the events are public news with generic actors. The
recordings were made against the App Service host and their URLs
rewritten to the D1 base URL, which serves the same router.
