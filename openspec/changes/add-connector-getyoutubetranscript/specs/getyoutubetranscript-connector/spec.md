# getyoutubetranscript-connector (delta)

## ADDED Requirements

### Requirement: GetYouTubeTranscript provider definition

The getyoutubetranscript provider SHALL declare name
`getyoutubetranscript`, `request.baseUrl`
`https://getyoutubetranscript.com/api/v1`, auth
`presets.auth.header("x-api-key")`, timeouts 60 s request / 75 s run,
credit pool `default` ("GetYouTubeTranscript credits"), a provider-level
`PER_CALL` model of 1 credit, and a provider-level `output.fromResponse`
that unwraps the vendor's `data` object. It SHALL NOT declare a
lifecycle or a `usage.consolidate`.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 7 `getyoutubetranscript#...` docs exist:
  `transcript`, `transcript/languages`, `video`, `search`,
  `channel/videos`, `playlist`, `video/comments`
- **AND** each `request.url` is the base URL plus the id's path, each
  shares the same `auth.inject` and `output.fromResponse` fn keys, and
  none carries `usage.consolidate` or a lifecycle

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 4xx or 5xx from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's body
  unchanged

### Requirement: One credit per successful call

Every endpoint SHALL bill 1 credit on every 2xx, an empty list page
included, matching what the vendor draws, and 0 on every non-2xx.

#### Scenario: A page with results

- **WHEN** `search` returns a 2xx page with one or more `video_results`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: An empty page

- **WHEN** `search` returns a 2xx page with `video_results: []`, or
  `transcript/languages` returns `languages: []`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: A failed call

- **WHEN** `video/comments` answers 404 COMMENTS_DISABLED
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: Transcript is the caption path only

`transcript` SHALL accept `v`, `language`, `timestamps` and `translate`
and SHALL refuse `mode` (and any other key) as INVALID_INPUT, so it never
starts a per-minute AI transcript.

#### Scenario: AI mode refused

- **WHEN** a caller sends `mode: "generate"`
- **THEN** the run fails INVALID_INPUT before any request is sent
