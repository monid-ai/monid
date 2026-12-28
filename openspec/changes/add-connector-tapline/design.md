# Design: add-connector-tapline

## D1. Ids and folders

The public id drops Tapline's route version: `/v2/pinterest/search` is
`tapline#pinterest/search` (`endpoint:` is set, the request path keeps the
version). Folders are
`endpoints/<platform>/<platform>-<summary>/endpoint.ts`; leaf names are
unique across groups as the compiler requires.

## D2. Billing

Each endpoint pins Tapline's `x-tapline-credit-cost` from
https://api.tapline.sh/openapi.json (2026-12-28) in Tapline credits:

- Single objects (a profile, a post, a property): `PER_CALL`.
- Lists (search, list, reviews), and every card that says
  "an empty result is free" (`empty: 0`): `PER_UNIT` `RESULT`, 1 when any
  top-level result array of the response is non-empty, else 0. An empty
  page bills nothing (the search1api posture).
- Two optional add-ons (`include_exact_stats` on TikTok profile videos,
  `include_author_region` on TikTok comments): `COMPOSITE`, one line for the
  page and one for the add-on. Exact stats cost 1 credit per 20 videos.
- A `not_found` costs 0 at Tapline, except YouTube subtitles, where Tapline
  charges 2 credits for a video without subtitles. Every non-2xx settles at
  zero here.
- No `consolidate`: the derived fold is the bill.

## D3. Inputs

Query and path schemas live in each endpoint's `schema/inputs.ts` and are `.strict()` mirrors of the OpenAPI
parameters: optionality only, no `.default()` (D25). Documented no-op
parameters are not mirrored.
Integer path params are digit strings, since path params are strings.

## D4. Fixtures and privacy

One fixture per endpoint, recorded live between 2026-12-08 and 2026-12-28
(headers dropped, PII scrub, trim). On top:

- Every photo and avatar link on a platform CDN, and every account id of a
  person, is a placeholder.
- Objects that describe a person (username, nickname, author and similar
  keys) have their strings replaced with `redacted`, except the handle or URL
  the call asked for.
- Post, comment and review text on people-heavy endpoints is redacted too.
- Zillow listing agents' names, phone and license numbers are redacted;
  brokerages and MLS names stay.
- Transcript and subtitle text is redacted; the timestamps stay.
- Long arrays and strings are shortened.

## D5. Tests

One suite, `provider.test.ts`, driven by `test-inputs.json` (the
litescrape and dataforseo layout), so a run compiles the catalog once:

- per endpoint: replay of the recorded fixture, the card's usage, and the
  body relayed verbatim; a 401; an unknown key
  rejected; a live test gated on `TAPLINE_API_KEY`;
- provider level: one shared auth and error fn, every doc names the User-Agent and a docs URL, the suite
  covers every compiled tapline id, a recorded 401 and 404, an empty page,
  and the strict-schema gate.
