# thor-connector

## ADDED Requirements

### Requirement: Thor endpoints are read-only NBA player data, free at launch

The Thor connector SHALL expose five GET endpoints under
`https://thor-api.nbabethor.com/v1/nba`, authenticated by the `X-API-Key`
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
