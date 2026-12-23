# Proposal: add-connector-thor

## Why

The catalog has no sports data. Thor (thor-api.com) is NBA and
NFL player data for prop research: how a player finished against the consensus closing
line, and why — a per-game autopsy that separates results decided by the
player from results decided by minutes (blowouts, foul trouble, early exits,
overtime). Agents building or checking prop models need exactly this next
to an odds feed; Thor sells no odds, so it complements the odds providers
rather than overlapping them. Nine synchronous GET endpoints, one API key, no
new engine capability.

## What Changes

- **connectors/thor** — 9 endpoints, `X-API-Key` auth, 15 s / 20 s timeouts,
  baseUrl `https://thor-api.com`:
  - `thor#nba/players` (`GET /v1/nba/players`): find players, Thor ids.
  - `thor#nba/players/{id}/hit-rates` (`GET /v1/nba/players/{id}/hit-rates`):
    over/under record and average margin against the closing line, last
    5/10/20 games and season, per market.
  - `thor#nba/players/{id}/autopsy` (`GET /v1/nba/players/{id}/autopsy`):
    each recent graded prop with minutes against the player's usual, fouls,
    final margin, overtime and one reason; a clean record that counts only
    the games he played his usual minutes.
  - `thor#nba/autopsy` (`GET /v1/nba/autopsy`): one night's graded props by
    reason.
  - `thor#nba/scanner` (`GET /v1/nba/scanner`): every player on a slate
    for one market (required): averages, minutes, usage, hit rates against
    the close and the opponent's rank against his position; `limit` keeps the
    top ones.
  - `thor#nba/minutes` (`GET /v1/nba/minutes`): tonight's minutes forecast,
    with a range, the injury report and a risk.
  - `thor#nfl/players` (`GET /v1/nfl/players`): find players, Thor ids.
  - `thor#nfl/players/{id}/hit-rates` (`GET /v1/nfl/players/{id}/hit-rates`):
    the same record for receptions, yards, passing touchdowns and anytime
    touchdown, last 5/10 games and season.
  - `thor#nfl/players/{id}/autopsy` (`GET /v1/nfl/players/{id}/autopsy`): the
    same idea with offense snap share in place of minutes.
- **FREE for the first month in the catalog**: a provider-level `FREE`
  model. A follow-up change moves Thor to a flat `PER_CALL` $0.002 in one USD
  pool; responses carry no usage receipt, so neither model needs
  `usage.consolidate`.
- **New category leaf** `sports-data` (connectors/categories.ts).
- Fixtures: the 401 for a malformed key is RECORDED (2026-12-16, shared chain
  `unauthorized.json`); the happy paths are `synthetic-`, shaped from Thor's
  production rows the same day. The four endpoints added on 2026-12-23
  (minutes and NFL) replay recorded responses.

## Capabilities

- `thor-connector`.

## Non-goals

- Signals (write), the live board and the WebSocket stream: read-only,
  synchronous endpoints first.
- Odds or lines: Thor does not expose them.

## Impact

New connector tree and one category leaf. No schema/engine contract change —
`ENGINE_VERSION` unchanged, no new `Unit`, preset or hook.
