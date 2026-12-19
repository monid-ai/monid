# hydrafetch-connector (delta)

## ADDED Requirements

### Requirement: Hydrafetch provider with a shared receipt and error digest

The provider SHALL declare `hydrafetch` at `https://api.hydrafetch.com/v1/web`, inject `X-API-Key`, set both timeouts to 120 s and declare the `default` pool ("Hydrafetch credits"). Its `usage.consolidate` SHALL claim `data.usage.creditsUsed` when present and remove `data.usage` from the output. Its `fromError` SHALL return `{ message, error_code, raw }` from `{ error: { code, message } }`.

#### Scenario: Page read settles on the receipt

- **WHEN** `hydrafetch#markdown` returns a page with `data.usage.creditsUsed: 1`
- **THEN** usage is `{ credits: { default: 1 }, evidence: { PAGE: 1 } }` and the output's `data` has no `usage`

#### Scenario: Provider error bills nothing

- **WHEN** a call answers 400 or 422 with the error envelope
- **THEN** usage is `{ credits: {}, evidence: {} }` and the run is a provider error

### Requirement: Nothing found costs nothing

`search`, `news` and `map` SHALL count 1 only when their result list is non-empty; `brand` SHALL count 1 only when the record has a name, an asset or a colour; `styleguide` SHALL count 1 only when `data` is not null; `index/jobs/search` SHALL count the jobs returned and bill per block of ten.

#### Scenario: Unresolved brand

- **WHEN** `hydrafetch#brand` answers 200 with `name: null` and no assets or colours
- **THEN** usage is `{ credits: {}, evidence: { RESULT: 0 } }`

#### Scenario: Two jobs

- **WHEN** `hydrafetch#index/jobs/search` with `limit: 3` returns 2 jobs
- **THEN** usage is `{ credits: { default: 1 }, evidence: { RESULT: 2 } }`

### Requirement: Every call answers synchronously

`markdown`, `scrape` and `screenshot` SHALL send `timeout` of at most 80,000 ms, defaulting to 80,000 when the caller sends none, so the call finishes inside Hydrafetch's 90 s synchronous answer instead of turning into a job to poll.

#### Scenario: Default time budget

- **WHEN** `hydrafetch#markdown` runs with only `url`
- **THEN** the wire body carries `timeout: 80000`
