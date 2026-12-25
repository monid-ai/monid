# tilion-connector (delta)

## ADDED Requirements

### Requirement: Tilion provider definition
The tilion provider SHALL declare name `tilion`, `request.baseUrl`
`https://back.tilion.dev/v1`, auth `presets.auth.bearer()`, timeouts 30 s
request / 60 s run, the category `browser-automation`, and a provider-level
`output.fromError` and `output.fromResponse`. The provider SHALL NOT declare a
credit pool or a lifecycle. No answer SHALL pass on a fact about Monid's own
Tilion account: its wallet, plan, quota, key or owner.

#### Scenario: Vendor non-2xx is zero-billed data
- **WHEN** any endpoint receives a non-2xx response from Tilion
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`

#### Scenario: A string detail is digested
- **WHEN** Tilion answers 400 `{detail: "unsafe url: ..."}`
- **THEN** the output is `{error: "request_refused", message, raw}` with the
  detail as `message`

#### Scenario: An object detail keeps its slug
- **WHEN** Tilion answers 404 `{detail: {error: "element_not_found"}}`
- **THEN** the output's `error` is `element_not_found`

#### Scenario: Host account fields never reach the buyer
- **WHEN** an error body carries `plan`, `tier`, `wallet`, `balance`,
  `credits`, `owner`, `required`, `redeem_url`, `checkout`, `upgrade` or
  `upgrade_url` at any depth
- **THEN** none of those keys is present in the output or under `raw`

#### Scenario: The cap on the caller's own input stays
- **WHEN** Tilion answers 422 `ttl_exceeds_plan` with `max_ttl`
- **THEN** the output keeps the slug, the message and `max_ttl` under `raw`

#### Scenario: An account refusal is a neutral answer
- **WHEN** Tilion answers 402 `insufficient_credits`, `quota_exceeded` or
  `premium_egress_exhausted`, 403 `account_suspended`, or a plain-string
  `detail` that names the API key or its spend limit
- **THEN** the output is `{error: "provider_unavailable", message,
  retryable: true}` with no `raw`

#### Scenario: The account-wide session cap reads as busy capacity
- **WHEN** Tilion answers 429 `concurrency_limit`
- **THEN** the output is `{error: "concurrency_limit", message,
  retryable: true}`, the message says to wait and retry, and there is no
  `raw`

#### Scenario: The shared key's throttle reads as busy capacity
- **WHEN** Tilion answers 429 `rate_limited`
- **THEN** the output is `{error: "rate_limited", message, retryable: true,
  retry_after_seconds}` with no `limit`, `scope` or `raw`

#### Scenario: Success bodies drop the owner
- **WHEN** a 2xx body carries a top-level `owner`
- **THEN** the output omits it and relays every other field

#### Scenario: premium_required becomes a plain notice
- **WHEN** a Read Page body carries a `premium_required` that is not null or
  false
- **THEN** the output's `premium_required` is
  `"residential unlock unavailable"`

### Requirement: The browser session is an owned resource
The connector SHALL define the resource `tilion/browser-session`.
`tilion#session` SHALL provision it with a seed of `session_id`, `created_at`,
`region`, `exit_tier` and `persona`; `tilion#session/{session_id}` SHALL
release it; every other endpoint that takes a session id SHALL declare `uses`
keyed on that id.

#### Scenario: Open provisions
- **WHEN** `tilion#session` receives 201 from Tilion
- **THEN** `resources.provisions` carries one `tilion/browser-session` seed
  whose `externalId` is the returned `session_id`

#### Scenario: A foreign session never reaches the vendor
- **WHEN** an endpoint runs with a `session_id` outside the ownership window
- **THEN** it answers 404 `not_found` with empty usage and makes no upstream
  call

#### Scenario: List Browsers is local
- **WHEN** `tilion#sessions` runs
- **THEN** it returns the owned rows only and makes no upstream call

### Requirement: Close Browser acknowledges locally and the resource releases
`tilion#session/{session_id}` SHALL make no upstream call, answer 202 and emit
one `releases` effect. The resource's `release` op SHALL send
`DELETE /session/{id}` and treat 2xx, 404 and a 410 with an object `detail`
as released. The resource SHALL resolve its paths against
`https://back.tilion.dev`.

#### Scenario: Local acknowledgement
- **WHEN** Close Browser runs on an owned session
- **THEN** the result is 202 with `status: "close_requested"` and
  `resources.releases` names that session

#### Scenario: Release is idempotent
- **WHEN** the `release` op's `DELETE` receives 404, or 410
  `browser_crashed`
- **THEN** it reports the session released

#### Scenario: An unreachable worker is not a released session
- **WHEN** the `DELETE` answers 410 with a plain-string `detail`
- **THEN** `release` throws

### Requirement: Release settles the session
The `release` op SHALL read `GET /session/{id}/status` before and after the
`DELETE` and return `settledUsage` for the three lines, computed as the
meters compute them. It SHALL use the later record when that record carries
`closed_at` and `egress_bytes_by_tier`, else the earlier one, with browser
time up to its `closed_at` or the answer's `Date` header. A failed read SHALL
NOT fail the release.

#### Scenario: Release settles from the closed record
- **WHEN** the `DELETE` succeeds and the status record that follows carries
  `closed_at` and `egress_bytes_by_tier`
- **THEN** `release` returns that record's readings as `settledUsage`

#### Scenario: The record is gone after the DELETE
- **WHEN** the status read after the `DELETE` answers 404, or its record has
  no `closed_at` or a null `egress_bytes_by_tier`, and the read before the
  `DELETE` carried `egress_bytes_by_tier`
- **THEN** `release` returns the earlier record's readings as `settledUsage`

#### Scenario: Neither read is usable
- **WHEN** neither status read gives a record that prices all three lines
- **THEN** `release` reports the session released with no `settledUsage`

### Requirement: Resource state follows the vendor's session state
The resource's `verify` and `refresh` ops SHALL read
`GET /session/{id}/status`, report active for `starting` and `ready`, report
inactive for `closed`, `expired`, `closing` and `dead`, for 404 and for a 410
with an object `detail`, and throw on any other state or status, a 410 with a
plain-string `detail` included.

#### Scenario: A closed session is inactive
- **WHEN** the status record says `state: "closed"`
- **THEN** `verify` returns `active: false`

#### Scenario: An unknown state is not guessed
- **WHEN** the status record carries a state outside the six known ones
- **THEN** the op throws

#### Scenario: An unreachable worker is not a verdict
- **WHEN** the status route answers 410 with a plain-string `detail`
- **THEN** `verify` and `refresh` throw

### Requirement: Every call is free and the resource is metered
Every tilion endpoint SHALL declare `UsageModelKind.FREE`. The resource SHALL
declare three `reconcileUsage` meters on the `default` credit: `browser-time`
at 15 credits per 3600 seconds, counted per second with no rounding,
`egress-premium` at 2500 credits per GiB of
residential, ISP and mobile bytes, and `egress-datacenter` at 50 credits per
GiB of datacenter bytes.

#### Scenario: A call settles nothing
- **WHEN** any endpoint completes with 2xx
- **THEN** usage is `{credits: {}, evidence: {}}`

#### Scenario: Browser time is counted per second
- **WHEN** a session was open for 61 seconds inside the window
- **THEN** `browser-time` consumes 61 × 15 / 3600 credits (about 0.254), not
  the 0.5 credit of two started minutes

#### Scenario: A failed meter read does not bill zero
- **WHEN** any meter's status read is non-2xx, or an egress meter reads a
  record with no `egress_bytes_by_tier` for a window that starts less than a
  day after `created_at`
- **THEN** the meter throws

### Requirement: Egress settles once per session
The status record carries lifetime byte totals, so an egress meter SHALL
answer 0 for a window whose start, taken to the whole second, is a day or
more after `created_at`.

#### Scenario: Egress is not billed again in a later period
- **WHEN** an egress meter's status read is 2xx for a window whose start,
  taken to the whole second, is a day or more after `created_at`
- **THEN** it consumes 0

### Requirement: Open Browser always opens a residential exit
`tilion#session` SHALL send `residential: true` on every create. The input
schema SHALL NOT expose `residential`, `profile`, `profile_id` or `proxy`, and
`proxy_type` SHALL accept `residential` and `isp` only.

#### Scenario: Default
- **WHEN** Open Browser runs with `{region: "us"}`
- **THEN** the wire body is `{residential: true, region: "us"}`

#### Scenario: residential is not an input
- **WHEN** Open Browser runs with `{residential: false}`
- **THEN** the run fails INVALID_INPUT

#### Scenario: Profiles are refused before the wire
- **WHEN** Open Browser runs with a `profile` key
- **THEN** the run fails INVALID_INPUT

### Requirement: Inputs are strict mirrors of the vendor contract
Every input schema SHALL be a `.strict()` mirror of the Tilion request model
with optionality only, and SHALL reject unknown keys before the wire.

#### Scenario: Unknown key
- **WHEN** an endpoint runs with a key its schema does not declare
- **THEN** the run fails INVALID_INPUT

#### Scenario: View Token takes no body fields
- **WHEN** `tilion#session/{session_id}/view-token` runs with
  `{readonly: true}`
- **THEN** the run fails INVALID_INPUT

### Requirement: Disabled endpoints are not compiled
`viewport` and `files-upload` SHALL be authored as `endpoint.disabled.ts` with
a `DISABLED.md` stating why, and SHALL NOT appear in the compiled catalog.

#### Scenario: Catalog count
- **WHEN** the connector is compiled
- **THEN** it yields 26 endpoints and 1 resource
