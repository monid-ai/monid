# feedrows-connector (delta)

## ADDED Requirements

### Requirement: FeedRows provider definition
The feedrows provider SHALL declare `request.baseUrl`
`https://feedrows.com/api/v1`, auth `presets.auth.header("x-api-key")`, one
`default` pool in FeedRows credits, and eight GET endpoints whose ids are the
vendor's own paths.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly these ids exist under `feedrows#`: `facebook/post-search`,
  `facebook/page-search`, `facebook/ads`, `adlibrary/google/ads`,
  `jobs/naukri/search`, `jobs/indeed/search`, `instagram/reels-search`,
  `amazon/bestsellers`

### Requirement: The vendor's receipt settles
Every endpoint SHALL settle `meta.credits_charged`, as evidence (`CREDIT`) and
as claim. `credits_charged` and `credits_left` SHALL leave the output.

#### Scenario: A page with rows
- **WHEN** a call answers 200 with `credits_charged` 1
- **THEN** usage is `{credits: {default: 1}, evidence: {CREDIT: 1}}` and
  `meta` holds only `request_id`

#### Scenario: A page without rows
- **WHEN** a call answers 200 with an empty list and `credits_charged` 0
- **THEN** the run succeeds and settles no credits

### Requirement: Error digest
`output.fromError` SHALL return `{code, message, retryable}` for errors about
the question or the platform, and
`{code: "provider_unavailable", message: "Service temporarily unavailable.
Retry later."}` for errors about the operator's key and for unknown codes. No
error SHALL settle credits.

#### Scenario: The platform did not answer
- **WHEN** FeedRows answers 502 `upstream_error` or `<platform>_refused`, or
  504 `timeout`
- **THEN** the output keeps code and message with `retryable: true`

#### Scenario: The key is out of credits
- **WHEN** FeedRows answers 402 `out_of_credits`
- **THEN** the output is the neutral `provider_unavailable`
