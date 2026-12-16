# Mapsdata connector

## ADDED Requirements

### Requirement: Authenticate Mapsdata requests

The connector SHALL inject the configured API key as `X-Api-Key` on every
same-origin Mapsdata request without exposing the credential to hooks.

#### Scenario: An endpoint is executed

- **WHEN** a caller runs a Mapsdata endpoint
- **THEN** the transport sends the configured key in `X-Api-Key`

### Requirement: Match the account billing model

The connector SHALL check the API key's billing model before paid submission.
Credit plans SHALL use separate Business Discoveries and enrichment-credit
pools. Usage-Based jobs SHALL use a single US dollar pool.

#### Scenario: A discovery returns fewer businesses than requested

- **WHEN** a credit-plan job reports fewer charged discoveries than `max_results`
- **THEN** settled usage equals the reported discoveries rather than the request cap

#### Scenario: Requested contact data is missing

- **WHEN** the terminal job reports zero contact credits charged
- **THEN** the connector settles no enrichment credits

#### Scenario: A Usage-Based job completes

- **WHEN** the terminal snapshot reports its total in hundredths of a US cent
- **THEN** the connector settles that amount in US dollars
- **AND** it does not charge a separate Business Discoveries pool

#### Scenario: The caller selects the wrong billing model

- **WHEN** the account's billing model differs from the estimate selector
- **THEN** Monid returns an input error without submitting a job

### Requirement: Bound paid work before execution

The connector SHALL estimate usage from the global `max_results` cap or
supplied business count and the contact types selected. Estimates SHALL use
the current account model's rates and vendor defaults.

#### Scenario: Contact enrichment is enabled for discovery

- **WHEN** a caller requests `N` results on a credit plan with the default email selections
- **THEN** the estimate is `N` discoveries and at most `2N` enrichment credits

### Requirement: Search across categories and locations

The connector SHALL send location IDs and category terms to the unified Mapsdata
search endpoint, supporting include/exclude scopes, category match modes, and
optional region/country coverage. A free preview SHALL accept the vendor body.

#### Scenario: Two categories and two cities are selected

- **WHEN** a caller sends two category terms and two city IDs
- **THEN** Mapsdata can preview four pairs and submit one deduplicated lead list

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

Account, search preview, catalogs, status, and results SHALL be free. Stored
job reads may repeat usage charged to the original job.

#### Scenario: A status snapshot reports prior usage

- **WHEN** the caller reads that snapshot directly
- **THEN** the read settles zero usage
