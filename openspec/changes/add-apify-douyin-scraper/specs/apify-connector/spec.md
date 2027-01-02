# apify-connector (delta)

## ADDED Requirements

### Requirement: Douyin keyword search

`apify#plutonus/douyin-scraper` SHALL require 1–50 distinct valid
`keywords` and integer `max_results` of 1–2000 per keyword. It SHALL start
one Actor with default build, memory and timeout, enable creator profiles,
disable mixes, research and downloads, and return default Dataset rows
unchanged. Monid SHALL use a 10,800 s run budget, 10 s poll
interval and 600 s HTTP deadline.

#### Scenario: Maximum search

- **WHEN** a caller requests 2000 results for each of 50 keywords
- **THEN** Monid forwards all terms together and estimates USD 399.00005
  for one start and up to 100,000 rows

#### Scenario: Partial or overlapping results

- **WHEN** the Actor succeeds with fewer distinct posts than requested
- **THEN** Monid preserves all `searchMatches` and any profile observations
  and charges USD 0.00005 plus USD 0.00399 per delivered row
- **AND** an empty Dataset incurs only the start fee

#### Scenario: Invalid input

- **WHEN** a caller omits a field, exceeds either bound, repeats a term
  or supplies media options or run controls
- **THEN** validation rejects the request before IO

#### Scenario: Actor failure

- **WHEN** the Actor fails, including when a multi-keyword base batch
  exceeds 256 MiB before the first write
- **THEN** Monid returns a provider error with zero usage

#### Scenario: Status request fails

- **WHEN** an Apify status check returns HTTP 502
- **THEN** Monid propagates the error with zero usage and does not restart
  the Actor, which may still be running
