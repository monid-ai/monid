# widulex-connector (delta)

## ADDED Requirements

### Requirement: Widulex provider definition with flat per-call pricing
The widulex provider SHALL declare name `widulex`, `request.baseUrl`
`https://mcp.widulex.xyz`, an empty credential shape with an identity
injector, timeouts 30 s request / 45 s run, a `default` USD credit pool, and a
provider-level `PER_CALL` model consuming 0.02 from that pool. The provider
SHALL NOT declare a lifecycle.

#### Scenario: A successful call bills $0.02
- **WHEN** any widulex endpoint returns a 200 MCP result
- **THEN** usage is `{credits: {default: 0.02}, evidence: {CALL: 1}}`

#### Scenario: No credentials are required or sent
- **WHEN** any widulex endpoint runs
- **THEN** no API key is required, and the request carries no authorization
  header

### Requirement: Endpoints speak the MCP tools/call envelope
Every widulex endpoint SHALL POST to `/mcp` with a JSON-RPC 2.0 `tools/call`
envelope naming its MCP tool (`saero_statistics`, `saero_top_positions`,
`saero_position`, `saero_top_owners`, `metric_summary`, `metric_top_lps`,
`metric_address`, `metric_pool`, `perpcity_summary`, `perpcity_daily`,
`perpcity_markets`), and SHALL use an endpoint id of `widulex#mcp/<tool>`.

#### Scenario: Tool arguments ride in params.arguments
- **WHEN** `widulex#mcp/saero_statistics` runs with `{}`
- **THEN** the wire body is a `tools/call` for `saero_statistics` with
  `arguments: {window: "7d", tier: "10k"}` after binding defaults

### Requirement: Input schemas mirror the MCP input schemas
Every `schema/inputs.ts` SHALL mirror its MCP tool's `inputSchema` with
optionality only — no `.default()` in the mirror, no invented fields. Defaults
SHALL be applied at the endpoint binding: `window` (7d for sAERO, 30d for
Metric), `tier` (10k), `basis` (`total`), `sort` (tool-specific), `limit` (10
or 30), and `min_value_usd` (0). `saero_position.id`,
`metric_address.address` and `metric_pool.pool` SHALL be required at the
binding.

#### Scenario: Missing identifier is refused before the wire
- **WHEN** `widulex#mcp/saero_position` runs without `id`, or
  `widulex#mcp/metric_address` runs without `address`
- **THEN** the run fails INVALID_INPUT before any HTTP call

#### Scenario: Bounds and enums are enforced
- **WHEN** `widulex#mcp/saero_top_positions` runs with `window: "1y"`,
  `limit: 0`, `limit: 201` or `sort: "sharpe"`
- **THEN** each run fails INVALID_INPUT

### Requirement: Output unwraps the MCP result text
The provider-level `output.fromResponse` SHALL parse
`result.content[0].text` as JSON and return the parsed object as the output.
If the text is not valid JSON it SHALL return `{raw: text}`; if the response
carries a JSON-RPC `error` it SHALL return `{error}`.

#### Scenario: Dashboard payload is the output
- **WHEN** `saero_statistics` returns its JSON text
- **THEN** the output is the parsed object with `source`, `data_through`,
  `window`, `tier` and `stats`, and has no `raw` key

#### Scenario: Non-JSON tool error text is preserved
- **WHEN** a tool answers with plain error text instead of JSON
- **THEN** the output is `{raw: "<text>"}` instead of a thrown error

### Requirement: The 11 tools are registered with agent-facing descriptions
The connector SHALL expose the 11 endpoints listed above, each with a
`displayName`, a one-line `summary`, and a `description` that states what the
tool answers, when to prefer a sibling tool, and the per-call price. The
provider SHALL declare categories `onchain-data`, `defi`, `yields` and
`derivatives`.

#### Scenario: Catalog exposes the full set
- **WHEN** the compiled catalog is listed for provider `widulex`
- **THEN** it contains 11 endpoints with the ids `widulex#mcp/<tool>`
