# scrappey-connector (delta)

## ADDED Requirements

### Requirement: Four endpoints on one vendor route, one key, one pool
The provider SHALL declare base URL `https://publisher.scrappey.com/api`, an
inline auth inject that adds the key as the `key` query parameter (and no
header), timeouts of 300 s request / 310 s run, and one credit pool
`default` ("Scrappey credits"). Every endpoint SHALL be `POST /v1` with a
declared `endpoint`: `/request`, `/markdown`, `/screenshot`, `/http`.

#### Scenario: The compiled catalog
- **WHEN** the bundle compiles
- **THEN** exactly `scrappey#http`, `scrappey#markdown`, `scrappey#request`
  and `scrappey#screenshot` exist, each with `request.url =
  https://publisher.scrappey.com/api/v1`, method POST, category
  `web-scraping`, and all four are in `connectors/ids.lock.json`

#### Scenario: The wire
- **WHEN** any endpoint runs
- **THEN** the request goes to `.../api/v1?key=<key>` with a JSON body and
  no `Authorization` header

### Requirement: Only what Scrappey charges is billed
The provider-level `lifecycle.start` SHALL relay the exchange and settle it
as a success only when the body is `data: "success"` with
`solution.verified: true`. Every other 2xx SHALL settle with a synthesized
status (CODE-0001 → 503, CODE-0064 → 504, CODE-0029 → 429, CODE-0058 /
CODE-0067 → 400, CODE-0027 → 422, otherwise 502) and `providerHttpStatus`
200. A vendor non-2xx SHALL be relayed as data.

#### Scenario: A blocked page
- **WHEN** Scrappey answers 200 `{data: "error", error: "...: CODE-0002"}`
- **THEN** the run is a provider error with status 502, providerHttpStatus
  200, usage `{credits: {}, evidence: {}}`, and output
  `{message, code: "CODE-0002", info?, raw}`

#### Scenario: Unverified or no verdict
- **WHEN** Scrappey answers 200 with `solution.verified: false`, or with
  `{status: "OK", webhook_id}`
- **THEN** the run is a provider error with status 502 and zero usage

#### Scenario: A plain-text refusal
- **WHEN** Scrappey answers 400 `This API key is invalid`
- **THEN** the run is a provider error with status 400, zero usage, and
  the text as `message`

### Requirement: Base and surcharge lines
`scrappey#request` and `scrappey#markdown` SHALL price
`browser_request` (1 credit) and `http_request` (0.1 credit) as 0|1 lines
counted from `solution.type`, plus `additional_cost` (0.1 credit per unit)
counted as `round(solution.additionalCost × 10)`. `scrappey#screenshot`
SHALL price a flat `browser_request` of 1 plus `additional_cost`.
`scrappey#http` SHALL be a flat 0.1 credit per call.

#### Scenario: A solved captcha
- **WHEN** a browser request succeeds with `solution.additionalCost: 0.6`
- **THEN** usage is 1.6 credits with `additional_cost: 6`

#### Scenario: Estimates without autoparse
- **WHEN** `scrappey#request` is estimated without `autoparse`
- **THEN** it promises 1 credit for a browser request and 0.1 with
  `requestType: "request"`

#### Scenario: Estimates with autoparse
- **WHEN** `scrappey#request` is estimated with `autoparse: true`
- **THEN** it adds 5 credits (1 with `model: "deepseek"`) to the base: 6
  (2) for a browser request, 5.1 (1.1) with `requestType: "request"`

### Requirement: Strict inputs without sessions
Every input schema SHALL be strict and SHALL NOT accept `session`.
The focused endpoints SHALL pin what they are for: `#markdown` sends
`cmd: "request.get"`, `markdown: true` and
`filter: ["markdown", "currentUrl", "statusCode"]`; `#screenshot` sends
`screenshot: true`, `screenshotUpload: true` and a filter keeping the link
and the base64 fallback; `#http` sends `requestType: "request"`.

#### Scenario: A session id is refused
- **WHEN** any endpoint is called with `session`
- **THEN** the input is rejected (`INVALID_INPUT`) before any request
