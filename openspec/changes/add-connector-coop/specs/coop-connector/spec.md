# coop-connector (delta)

## ADDED Requirements

### Requirement: Coop provider definition

The coop provider SHALL declare name `coop`, `request.baseUrl`
`https://coopwork.ai`, auth `presets.auth.header("X-Coop-Client-Key")` with
the default credentials shape, the static header
`Accept: application/json, text/event-stream`, timeouts 30 s request / 30 s
run, a FREE usage model, category `team-collaboration`, and a provider-level
`output.fromResponse`. It SHALL NOT declare a lifecycle, a
`usage.consolidate`, a credit pool or an `output.fromError`.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly eight `coop#...` docs exist: `join`, `list_tasks`,
  `add_task`, `update_task`, `list_notes`, `add_note`, `read_channel`,
  `send_message`
- **AND** each is a `POST` to `https://coopwork.ai/mcp`, FREE, with the same
  `auth.inject` and `output.fromResponse` fn keys
- **AND** the eight `input.toRequest` fns are distinct, differing only by the
  tool name

### Requirement: One JSON-RPC tools/call per run

Each endpoint SHALL send exactly one request whose body is
`{jsonrpc: "2.0", id: 1, method: "tools/call", params: {name: <tool>,
arguments: <validated body>}}`, with the client key in `X-Coop-Client-Key`.

#### Scenario: The wire

- **GIVEN** a valid body for any coop endpoint
- **WHEN** it runs
- **THEN** one POST reaches `https://coopwork.ai/mcp` carrying that envelope,
  the endpoint's tool name and the body unchanged as `arguments`

### Requirement: Inputs mirror the tool's published inputSchema

Each endpoint's body schema SHALL mirror its tool's `inputSchema` from
Coop's `tools/list`: a required `code`, the same optional fields, bounds and
enums, and no unknown keys.

#### Scenario: Validation before the wire

- **WHEN** a body lacks `code`, carries an unknown key, or breaks a bound
  (a 2-character note title, a 121-character task title, an unknown status)
- **THEN** the run fails with `INVALID_INPUT` and nothing is sent

### Requirement: Output is the tool's answer

`output.fromResponse` SHALL return `{ok: true, ...structuredContent, text}`
for a successful tool result, and `{ok: false, error}` when the JSON-RPC
body carries `error` or the result carries `isError: true`. `text` is the
tool's text content blocks joined by blank lines.

#### Scenario: A tool failure is data

- **WHEN** Coop answers HTTP 200 with `isError: true` (an unknown seat code,
  a task held by another person)
- **THEN** `isProviderError` is false, usage is `{credits: {}, evidence: {}}`
  and the output is `{ok: false, error: <Coop's message>}`

#### Scenario: An unknown client key

- **WHEN** Coop answers 401 to an unknown `X-Coop-Client-Key`
- **THEN** `isProviderError` is true and usage is `{credits: {}, evidence: {}}`
