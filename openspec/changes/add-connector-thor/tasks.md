# Tasks: add-connector-thor

## 1. Provider + schemas

- [x] 1.1 provider.ts: X-API-Key auth, baseUrl, 15/20 s timeouts,
      provider-level FREE for the launch month (no consolidate)
- [x] 1.2 schema/common.ts: market enum, player (id or name), ISO date
- [x] 1.3 categories.ts: `sports-data` leaf

## 2. Endpoints (9)

- [x] 2.1 nba/players: GET, q / team_id / limit / cursor
- [x] 2.2 nba/players/{id}/hit-rates: GET, market / window
- [x] 2.3 nba/players/{id}/autopsy: GET, market / last
- [x] 2.4 nba/autopsy: GET, date / market / reason / limit
- [x] 2.5 nba/scanner: GET, date / market / limit
- [x] 2.6 nba/minutes: GET, date / team_id / player_id
- [x] 2.7 nfl/players: GET, q / team_id / limit / cursor
- [x] 2.8 nfl/players/{id}/hit-rates: GET, market / window
- [x] 2.9 nfl/players/{id}/autopsy: GET, market / last

## 3. Fixtures + tests

- [x] 3.1 Recorded 401 (malformed key, 2026-12-16), shared chain
- [x] 3.2 Synthetic happy: autopsy and players, from production rows
- [x] 3.3 Tests, one suite per endpoint: happy replay with record counts and
      free (zero usage); compiled-schema gates (near-valid bad input plus a
      passing near-twin via estimateEndpoint); 401 provider error with
      isProviderError on every endpoint; live shape gated on THOR_API_KEY
- [x] 3.3a Happy bodies for hit-rates, night autopsy and scanner are the
      output of Thor's own handler SQL, run read-only on production rows
      (2026-12-16); autopsy and players shaped from the same rows
- [ ] 3.4 Replace synthetic happy fixtures via `deno task record` with
      THOR_API_KEY
- [ ] 3.5 Follow-up change after the launch month: PER_CALL $0.002, one USD
      `default` pool

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal / spec / tasks
- [x] 4.2 Verify: fmt · lint · check · ids:check · test
