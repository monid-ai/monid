# Mapsdata connector

## ADDED Requirements

### Requirement: Authenticate Mapsdata requests

The connector SHALL inject the configured API key as `X-Api-Key` on every
same-origin Mapsdata request without exposing the credential to hooks.

#### Scenario: An endpoint is executed

- **WHEN** a caller runs a Mapsdata endpoint
- **THEN** the transport sends the configured key in `X-Api-Key`

### Requirement: Model independent Mapsdata balances

The connector SHALL declare Business Discoveries separately from contact
enrichment credits and SHALL settle paid jobs from the terminal snapshot's
`discoveries_charged` and `credits_charged` values.

#### Scenario: A discovery returns fewer businesses than requested

- **WHEN** the terminal job reports fewer charged discoveries than `maxResults`
- **THEN** settled usage equals the reported discoveries rather than the request cap

#### Scenario: Requested contact data is missing

- **WHEN** the terminal job reports zero contact credits charged
- **THEN** the connector settles no enrichment credits

### Requirement: Bound paid work before execution

The connector SHALL require `maxResults` for discovery and SHALL estimate the
maximum selected contact-credit cost for enrichment.

#### Scenario: Contact enrichment is enabled for discovery

- **WHEN** a caller requests `N` results with contact enrichment enabled
- **THEN** the estimate is at most `N` discoveries and `8N` enrichment credits

### Requirement: Run paid operations as durable jobs

The connector SHALL submit each paid operation with a run-stable idempotency
key, poll its public job-status route, and return the terminal job snapshot.

#### Scenario: A job remains active

- **WHEN** status is queued, starting, running, importing, enriching, paused, or cancelling
- **THEN** the Monid run remains running and polls again

#### Scenario: A job completes

- **WHEN** status is `completed`
- **THEN** the terminal snapshot is returned and its usage is settled

### Requirement: Do not rebill stored reads

The status and results endpoints SHALL be free even though their payloads may
repeat usage charged to the original paid job.

#### Scenario: A status snapshot reports prior usage

- **WHEN** the caller reads that snapshot directly
- **THEN** the read settles zero usage
