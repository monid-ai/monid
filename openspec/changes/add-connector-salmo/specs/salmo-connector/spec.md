# SALMO discovery connector

## Public read-only endpoints

- `salmo#api/v1/proof`: GET aggregate forward-validation proof
  (`schema_version: "1.0"`). Primary Pinnacle CLV and secondary Betfair
  Exchange CLV stay strictly separate (`blended: false`) with `coverage_ratio`.
- `salmo#api/v1/leagues`: GET catalog reporting 10 registered leagues, 8 public
  active European football leagues (6 Core GO + 2 Pilot), 2 shadow observation
  leagues (identifiers omitted), and structured `market_status`.
- `salmo#api/v1/overview`: GET positioning, `$0/call` discovery tier, validation
  gate (`150-200 settled picks`), and official documentation links.

All endpoints SHALL use `UsageModelKind.FREE`, explicit empty credential schema,
and a pass-through auth hook. No fake API key SHALL be required. No hosted relay
deployment support is inferred from the local compiler/engine test alone.

Replay tests SHALL execute compiled artifacts offline, use an empty credential
resolver, verify auth headers are absent, assert zero usage, reject unexpected
query/body inputs, cover zero-billed upstream 503 without retry, and assert deep
removal of all five disallowed raw-quote fields (`best_odds`, `best_bookmaker`,
`sharp_open_odds`, `sharp_close_odds`, `bookmaker_offers`).

All authored text SHALL use UTF-8 and LF. No production source edits, paid
Monid calls, or external publication actions are performed in this change.
