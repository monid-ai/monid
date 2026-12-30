# thor-connector

## ADDED Requirements

### Requirement: Thor endpoints are read-only player data, free at launch

The Thor connector SHALL expose nine GET endpoints under
`https://thor-api.com/v1/nba` and `/v1/nfl`, authenticated by the `X-API-Key`
header, billed under a provider-level `FREE` model for the launch month, with
no vendor meter.

#### Scenario: a successful call bills nothing at launch

- **WHEN** `thor#nba/players/{id}/autopsy` returns 200
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: a refused key is data

- **WHEN** Thor answers 401 `invalid_api_key`
- **THEN** the run completes as a provider error with zero usage

### Requirement: the autopsy names why each prop went over or under

`thor#nba/players/{id}/autopsy` SHALL return, for each recent graded prop,
the line, the result, minutes against the player's usual, fouls, the final
margin, overtime and one reason among normal_minutes, extra_minutes,
overtime, short_minutes, blowout, foul_trouble and left_early, plus the
record, a clean record and the count by reason.

#### Scenario: clean record leaves minute-decided games out

- **WHEN** two of three recent games are normal_minutes
- **THEN** `clean.games` is 2

### Requirement: the NFL autopsy uses snaps in place of minutes

`thor#nfl/players/{id}/autopsy` SHALL return, for each recent graded prop,
the line, the result, the offense snap share against the player's usual, the
final margin and one reason among normal_snaps, extra_snaps, short_snaps,
blowout, left_early and no_snap_data, plus the record, a clean record and the
count by reason.

#### Scenario: clean record leaves snap-decided games out

- **WHEN** one of three recent games is normal_snaps
- **THEN** `clean.games` is 1
