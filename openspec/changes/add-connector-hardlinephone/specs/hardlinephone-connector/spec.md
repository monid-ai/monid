# hardlinephone-connector (delta)

## ADDED Requirements

### Requirement: Hardline Phone provider definition
The hardlinephone provider SHALL declare name `hardlinephone`,
`request.baseUrl` `https://hardlinephone.com`, auth `presets.auth.bearer()`,
timeouts 20 s request / 20 s run, and a provider-level `usage.model` of
`UsageModelKind.FREE`. The provider SHALL NOT declare a lifecycle or a
`usage.consolidate` — the vendor reports no per-call cost claim.

#### Scenario: Every endpoint is free at the Monid layer
- **WHEN** any `hardlinephone#*` endpoint settles, success or provider error
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: Each endpoint wraps the vendor's shared MCP JSON-RPC envelope
The vendor's native API is one endpoint, `POST /mcp`, taking
`{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":<tool>,
"arguments":{...}}}` for every tool. Each `hardlinephone#*` endpoint SHALL
declare `request: {method: "POST", path: "/mcp"}`, an `endpoint:` override
naming its own tool (e.g. `/remote_tap`) so its id does not collide with its
siblings, an `input.schema.body` mirroring that tool's own MCP
`inputSchema`, and an `input.toRequest` that wraps the validated body into
the JSON-RPC envelope with a literal `params.name`.

#### Scenario: The wire body is the JSON-RPC envelope, not the caller's body
- **WHEN** `hardlinephone#remote_tap` runs with
  `{hardware_id: 101, x: 540, y: 1200}`
- **THEN** the request sent is `POST /mcp` with body
  `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":
  "remote_tap","arguments":{"hardware_id":101,"x":540,"y":1200}}}`

#### Scenario: Endpoint ids don't collide on the shared path
- **WHEN** the catalog is inspected
- **THEN** `hardlinephone#list_plans`, `hardlinephone#remote_tap`, and every
  other endpoint in this connector each have a distinct id despite sharing
  `request.path "/mcp"`

### Requirement: Output unwraps the MCP content envelope into a plain object
Every endpoint's `output.fromResponse` SHALL read `result.content` /
`result.isError` out of the JSON-RPC response and return a plain JSON object
exposing at least `ok` (the negation of `isError`) and, where the tool
returns a `text` content block, `message`. `remote_screenshot_url`
additionally exposes `imageUrl`, read from its `resource_link` content
block's `uri`.

#### Scenario: A successful tool call
- **WHEN** `hardlinephone#remote_wake` returns `result.isError: false` with
  a text block `"Woke screen on Pixel 7a #1."`
- **THEN** the output is `{ok: true, message: "Woke screen on Pixel 7a #1."}`

#### Scenario: A tool-level failure inside a 200
- **WHEN** `hardlinephone#remote_wake` returns HTTP 200 with
  `result.isError: true` and a text block `"Device is offline."`
- **THEN** `isProviderError` is false (it is a normal 200), usage is zero,
  and the output is `{ok: false, message: "Device is offline."}`

#### Scenario: Missing or invalid auth is a transport-level provider error
- **WHEN** the request carries no valid Bearer token
- **THEN** the vendor answers HTTP 401 with a JSON-RPC `error` object,
  `isProviderError` is true, usage is zero, and `output.message` is the
  `error.message` string (e.g. `"Unauthorized"`), not `"Unknown error"`

#### Scenario: A screenshot URL is lifted out of the resource_link block
- **WHEN** `hardlinephone#remote_screenshot_url` returns a `resource_link`
  content block with `uri: "https://hardlinephone.com/mcp/screenshots/
  abc123.png"` alongside a markdown-image text block
- **THEN** the output is
  `{ok: true, imageUrl: "https://hardlinephone.com/mcp/screenshots/
  abc123.png", message: "![...](https://hardlinephone.com/mcp/screenshots/
  abc123.png)"}`

### Requirement: Inline-image and stay-awake endpoints
`remote_screenshot` and `remote_camera_photo` SHALL read an `image` content
block (not `text`) in `output.fromResponse` and expose its base64 data and
mime type as `imageBase64`/`mimeType`. `remote_stay_awake` SHALL accept an
optional `enabled` boolean — omitted reads the current setting, present
changes it — and otherwise follow the plain text-unwrap pattern.

#### Scenario: An inline screenshot is lifted out of the image block
- **WHEN** `hardlinephone#remote_screenshot` returns an `image` content
  block with `data: "<base64>"` and `mimeType: "image/png"`
- **THEN** the output is `{ok: true, imageBase64: "<base64>", mimeType:
  "image/png"}`

#### Scenario: remote_stay_awake reads when enabled is omitted
- **WHEN** `hardlinephone#remote_stay_awake` runs with only `hardware_id`
- **THEN** the wire body's `arguments` carries no `enabled` key, and the
  vendor's response text states the current ON/OFF state without changing it

### Requirement: Camera endpoints
`remote_camera_photo` and `remote_camera_photo_url` SHALL follow the same
pattern as the other remote-control endpoints. `remote_camera_photo`'s
`output.fromResponse` SHALL read an `image` content block (not `text`) and
expose its base64 data and mime type as `imageBase64`/`mimeType`.
`remote_camera_photo_url` SHALL follow `remote_screenshot_url`'s
`resource_link` → `imageUrl` pattern.

#### Scenario: An inline camera photo is lifted out of the image block
- **WHEN** `hardlinephone#remote_camera_photo` returns an `image` content
  block with `data: "<base64>"` and `mimeType: "image/jpeg"`
- **THEN** the output is `{ok: true, imageBase64: "<base64>", mimeType:
  "image/jpeg"}`

### Requirement: Billing/account endpoints are plain FREE endpoints, not a resource
`buy_plan`, `request_topup`, `confirm_topup_sent`, `withdraw`,
`list_subscriptions`, and `cancel_subscription` SHALL be declared as plain
declarative endpoints identical in shape to the remote-control endpoints —
same `request`/`endpoint`/`input`/`output` pattern, `UsageModelKind.FREE`
inherited from the provider, no `resources.uses` binding and no lifecycle.
`buy_plan` and `withdraw` SHALL state in their own `meta.description` that
they move the caller's own vendor-side balance, not Monid credits.
`request_topup` and `confirm_topup_sent` SHALL share one `crypto` enum
(`zHardlinephoneCrypto` in `connectors/hardlinephone/schema/crypto.ts`)
rather than each declaring their own copy.

#### Scenario: Billing endpoints bill nothing to Monid
- **WHEN** `hardlinephone#buy_plan` runs and the vendor's own balance is
  debited for a real subscription
- **THEN** the Monid-side usage returned is still `{credits: {}, evidence:
  {}}` — the debit is entirely vendor-side and invisible to this fn

#### Scenario: Insufficient balance is a tool-level failure, like any other
- **WHEN** `hardlinephone#buy_plan` or `hardlinephone#withdraw` returns HTTP
  200 with `result.isError: true` for an insufficient-balance error
- **THEN** the output is `{ok: false, message: "Insufficient balance. ..."}`
  and usage settles at zero, the same as `remote_wake`'s device-offline case

#### Scenario: The two top-up endpoints share one crypto enum
- **WHEN** the compiled input schemas for `hardlinephone#request_topup` and
  `hardlinephone#confirm_topup_sent` are inspected
- **THEN** both declare the identical `crypto` enum (bitcoin, lightning,
  monero, usdc_erc20, usdc_trc20, usdc_sol, usdt_trc20, usdt_erc20,
  usdt_sol, usdt_binance), sourced from one shared schema file
