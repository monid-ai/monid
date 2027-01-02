# Tasks: add-connector-noise

## 1. Connector

- [x] 1.1 `provider.ts`: keyless auth (no-op inject + an empty,
      non-strict credential shape, design D1),
      `https://api.bringnoise.com` base URL, `Accept: application/json`,
      provider `FREE` model, provider `docsUrl` inherited by every
      endpoint, notes (envelope, machine-written transcripts and citing,
      error shape, the per-address rate limits every caller shares)
- [x] 1.2 `schema/common.ts`: show id/slug, episode id, host/guest role
- [x] 1.3 Fourteen endpoint defs with strict per-endpoint schemas mirroring
      https://bringnoise.com/openapi.json; `q` required at the search
      binding; `zNoQuery` on the path-only and parameterless GETs; one
      shared `fromResponse` on `shows/{slug}` and `episodes/{id}` keeping
      the show and its episodes minus the listener-keyed fields (design
      D3); search's `speaker` pointed at `transcripts/speakers`
- [x] 1.4 `podcasts` leaf in `connectors/categories.ts` (PR #269's id and
      wording); `connectors/ids.lock.json` updated

## 2. Fixtures + tests

- [x] 2.1 Recorded happy chain per endpoint (`deno task record`,
      2026-12-18); recorded error chains for the six lookups and
      search (404); one recorded 429, the speaker lookup's error and
      the stand-in for the six endpoints with no gate-valid input Noise
      rejects, as provider-level shared chains bound with
      `{{request.url}}` / `{{request.origin}}` (no test rewrites a
      url): `synthetic-rate-limited` (bare `{{request.url}}`: people, topics,
      trends, transcripts/summary), `rate-limited-q` (the recorded
      `{{request.url}}?q=huber`: the speaker lookup, shows/lookup) and
      `synthetic-rate-limited-transcript` (transcripts/episodes/{id}, whose path
      id no `{{request.url}}` chain can carry). The transcript and
      speaker lookup happy chains sit beside them, bound the same way
      (`transcript`, `transcript-speakers`). The show and episode chains
      hand-edited: every listener-keyed record holds a non-empty
      placeholder so the strip is proven against it
- [x] 2.2 Per endpoint: happy replay (whole usage, output equals the
      recorded body or, on show and episode, the body minus the stripped
      fields), provider-error replay, schema gate (near-valid bad input
      rejected, near twin accepted) and a live test gated on
      `liveSkip("noise")`
- [x] 2.3 `provider.test.ts`: the 14 compiled ids and their urls, one
      shared inject fn and the synthesized usage fns on every doc, keyless
      credentials, the one shared `fromResponse`, category and docs URL,
      no price in the copy, and a run with no credential (and with a stray
      key) that sends no credential header
- [x] 2.4 Every endpoint run live (2026-12-18)
- [x] 2.5 `deno fmt --check`, `deno lint`, `deno task ids:check` and
      `bash scripts/test-ci.sh` pass

## 3. Before merge (vendor side)

- [ ] 3.1 Noise's backend stops sending the `World` app state and the
      listener-keyed fields on public show and episode reads, and its
      spec drops them (design D3)
- [ ] 3.2 Noise's spec states the bounds this mirror reads from its
      descriptions: `q` required on search, `role` and `sort` enums,
      `limit`/`offset`/`from` minimum and maximum, one-character `letter`
- [ ] 3.3 Keyless vs a partner key for Monid settled with the maintainers
      (design D1, D2)
- [ ] 3.4 Noise's advertised RateLimit-* headers for search and the speaker
      lookup match the search budget that actually answers 429, or the
      reverse (design D2)
