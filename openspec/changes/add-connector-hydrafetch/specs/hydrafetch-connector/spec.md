# hydrafetch-connector (delta)

## ADDED Requirements

### Requirement: Hydrafetch provider with a shared receipt and error digest

The provider SHALL declare `hydrafetch` at `https://api.hydrafetch.com/v1/web`, inject `X-API-Key`, set a 120 s request timeout and a 310 s run timeout, past the vendor's 300 s job cap and declare the `default` pool ("Hydrafetch credits"). Its `usage.consolidate` SHALL claim `data.usage.creditsUsed` when present and remove `data.usage` from the output. Its `fromError` SHALL return `{ message, error_code, raw }` from `{ error: { code, message } }`.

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

### Requirement: A slow call is polled to completion

Hydrafetch answers inline for up to 90 s and then answers 202 with a job that keeps running and still charges when it finishes. The provider SHALL declare a lifecycle whose start settles any answer other than 202 at once and turns a 202 into a run on its `jobId`, and whose poll reads `GET /v1/web/jobs/{id}`: `completed` SHALL settle 200 on the job's `result`, which is exactly the inline body, so the same evidence and receipt apply; `failed` SHALL settle at the job's `error.status` as an error envelope with zero usage; `running`, a 429 or a 5xx on the status read SHALL keep polling.

#### Scenario: Slow page

- **WHEN** `hydrafetch#markdown` answers 202, the first status read fails with 503, the next reports `running` and the third `completed`
- **THEN** the run settles 200 with the page and usage `{ credits: { default: 1 }, evidence: { PAGE: 1 } }`

#### Scenario: Slow page that fails

- **WHEN** `hydrafetch#markdown` answers 202 and the job ends `failed` with status 422
- **THEN** the run settles 422 with zero usage
