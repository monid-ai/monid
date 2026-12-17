# exa-connector (delta)

## MODIFIED Requirements

### Requirement: Search is priced by search type
`exa#search` SHALL accept `type` values `auto` (default), `lite`,
`instant`, `fast`, `neural`, `deep-lite`, `deep` and `deep-reasoning`, and
SHALL meter the base price as one PER_UNIT cell per published rate:
`lite_search` $0.004 (lite, instant, neural), `standard_search` $0.007
(auto, fast), `deep_search` $0.012 (deep-lite, deep) and
`deep_reasoning_search` $0.015 (deep-reasoning), each covering the first
10 results. `additional_result` SHALL meter $0.001 per result above 10 and
`summary` $0.001 per returned result carrying a summary. Exa's
`costDollars.total` SHALL settle the run (provider consolidate).
`exa#search` SHALL use a 60 s request timeout and 70 s run timeout so
that deep types (deep-reasoning takes up to about 40 s) can complete;
provider defaults SHALL remain unchanged.

#### Scenario: A default search is billed at the auto rate
- **WHEN** `exa#search` runs with no `type` and returns 3 results
- **THEN** evidence is `{standard_search: 1}`

#### Scenario: Instant with extra results and summaries
- **WHEN** the estimate runs for `type: "instant"`, `numResults: 12`,
  `contents.summary: {}`
- **THEN** evidence is `{lite_search: 1, additional_result: 2,
  summary: 12}` and credits are $0.018

#### Scenario: Summaries settle on delivered results
- **WHEN** `exa#search` runs with `type: "instant"`, `numResults: 12`,
  `contents.summary: {}`, and Exa returns 11 results, 3 of them carrying
  a summary, with no `costDollars` receipt
- **THEN** usage is `{credits: {default: 0.008}, evidence:
  {lite_search: 1, additional_result: 1, summary: 3}}`

## ADDED Requirements

### Requirement: Search categories include publication
`exa#search`, `exa#search/lite` and `exa#search/deep` SHALL accept
`category: "publication"` (Exa's scholarly publication index: research
papers, preprints and journal articles) and SHALL keep accepting
`"research paper"`.

#### Scenario: Publication category is accepted
- **WHEN** any of the three endpoints runs with `category:
  "publication"` or `category: "research paper"`
- **THEN** the input passes validation

### Requirement: Search notes name the parameters lite rejects
`exa#search` SHALL note which of the parameters it exposes Exa rejects
under `type: "lite"` with a 400 that is not charged: `outputSchema`,
`systemPrompt`, `additionalQueries`, `contents.summary`,
`contents.subpages`, `contents.subpageTarget`, `contents.extras` and
`contents.maxAgeHours`. It SHALL point `additionalQueries` to `deep-lite`
or `deep` and the others to `auto`, and SHALL NOT claim that parameters
outside this list are rejected.

#### Scenario: A lite request with a parameter lite rejects
- **WHEN** a caller reads the `exa#search` notes before sending
  `type: "lite"` with `contents.subpages`
- **THEN** the notes say lite rejects it with a 400 that is not charged,
  and to use `type: "auto"`

#### Scenario: A lite request with additionalQueries
- **WHEN** a caller reads the `exa#search` notes before sending
  `type: "lite"` with `additionalQueries`
- **THEN** the notes point it to `deep-lite` or `deep`, not to `auto`,
  because Exa runs `additionalQueries` only with a deep type

#### Scenario: A lite request with a parameter the note does not name
- **WHEN** a caller sends `type: "lite"` with `contents.snapshotAsOf`,
  which the body schema does not list but passes through to Exa
- **THEN** the notes do not say it is rejected, since Exa accepts it
  under lite

### Requirement: Lite search endpoint
The connector SHALL provide `exa#search/lite` (public path
`/search/lite`, wire `POST /search`, `web-search`) whose body accepts only
`query`, `numResults`, `category`, `includeDomains`, `excludeDomains`,
`startPublishedDate`, `endPublishedDate`, `userLocation`, `moderation`
and `contents` (`text`, `highlights`).
Unsupported fields, including a
caller-supplied `type`, SHALL fail with `INVALID_INPUT` before any upstream
call. Accepted requests SHALL carry `type: "lite"`. It SHALL bill PER_CALL
$0.004 flat and cap `numResults` at 10 at the binding (default 10).
The compiled `numResults` description SHALL be "Number of results (1-10)."
The compiler SHALL synthesize the empty estimate/evidence functions.

#### Scenario: A lite search costs $0.004
- **WHEN** `exa#search/lite` returns 200 with 3 results and
  `costDollars.total` 0.004
- **THEN** usage is `{credits: {default: 0.004}, evidence: {CALL: 1}}`
  with no mismatch

#### Scenario: Unsupported fields are rejected before the wire
- **WHEN** the body carries `type: "deep"`, `stream`, `outputSchema`,
  `contents.summary`, `contents.snapshotAsOf` or `compliance`
- **THEN** the run fails with `INVALID_INPUT` and no upstream call

#### Scenario: Lite result limit
- **WHEN** `numResults` is 11
- **THEN** the run fails with `INVALID_INPUT` and no upstream call
- **AND** the near-twin with 10 results is accepted

#### Scenario: Lite estimate is flat
- **WHEN** any accepted lite input is estimated
- **THEN** usage is `{credits: {default: 0.004}, evidence: {CALL: 1}}`

### Requirement: Deep search endpoint
The connector SHALL provide `exa#search/deep` (public path
`/search/deep`, wire `POST /search`, `web-search`) whose binding accepts
only `deep-lite` and `deep` (default), caps `numResults` at 10 (default
10), and omits `summary` from strict contents options. It SHALL use a
60 s request budget (70 s run) and bill flat PER_CALL $0.012. Its compiled
`numResults` description SHALL be "Number of results (1-10)." The compiler
SHALL synthesize the empty estimate/evidence functions. Deep-reasoning,
more results and result summaries remain available on `exa#search`.

#### Scenario: Structured output with grounding
- **WHEN** `exa#search/deep` runs with an `outputSchema` and no `type`
- **THEN** output carries `output.content` and `output.grounding`, and
  usage is `{credits: {default: 0.012}, evidence: {CALL: 1}}`

#### Scenario: Deep flat-price limits are enforced
- **WHEN** the body carries `type: "deep-reasoning"`, `numResults: 11`,
  or `contents.summary`
- **THEN** the run fails with `INVALID_INPUT` and no upstream call
- **AND** the near-twins `type: "deep-lite"`, `numResults: 10`, and
  `contents.highlights: true` are accepted

#### Scenario: Deep estimate is flat
- **WHEN** any accepted deep input is estimated
- **THEN** usage is `{credits: {default: 0.012}, evidence: {CALL: 1}}`

### Requirement: Deep search request body
`exa#search/deep` SHALL send `type: "deep"` when the caller omits it, and
SHALL strip only a top-level `stream`: a `stream` property inside a
caller's `outputSchema` SHALL be sent unchanged.

#### Scenario: The stream strip is top-level only
- **WHEN** `exa#search/deep` runs with `stream: true`, no `type`, and an
  `outputSchema` whose properties include a required `stream`
- **THEN** the body sent to Exa has no top-level `stream`, carries the
  `outputSchema` unchanged and `type: "deep"`

### Requirement: Lite search does not offer Snapshot or HIPAA mode
`exa#search/lite` SHALL NOT offer `contents.snapshotAsOf` or `compliance`.
A Snapshot search answers without a `costDollars` receipt, so its price is
not confirmed; HIPAA mode is enterprise-only, and our Exa account answers
403 `FEATURE_DISABLED`.

#### Scenario: Snapshot and HIPAA mode are rejected before the wire
- **WHEN** the body carries `contents.snapshotAsOf` or `compliance`
- **THEN** the run fails with `INVALID_INPUT` and no upstream call
