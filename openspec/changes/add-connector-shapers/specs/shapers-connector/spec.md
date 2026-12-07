# shapers-connector (delta)

## ADDED Requirements

### Requirement: Shapers provider definition
The shapers provider SHALL declare name `shapers`, `request.baseUrl` `https://mcp.shapers.si`, `auth.inject` via `presets.auth.header("X-API-Key")`, `timeouts` 90 s request / 90 s run, credit pool `default` ("US dollars"), and `output.fromError` mapping `{error, code?}` into `{message, error_code?, raw}`.

### Requirement: Published USD pricing and zero-billing on empty or error results
`shapers#find-candidates` ($1.25), `shapers#find-similar-projects` ($0.75), and `shapers#get-profile` ($0.10) SHALL each declare `UsageModelKind.PER_UNIT` over `Unit.RESULT`, estimate `RESULT: 1`, and settle `RESULT: 0` when the response carries `isError: true`, `coverage: "not_covered"`, `coverage: "enrichment_unavailable"`, `total_count: 0`, an empty primary array/identity, or an HTTP non-2xx status.

#### Scenario: Empty or not_covered shortlist settles at zero
- **WHEN** `POST /tools/find_candidates` returns `candidates: []` with `coverage: "not_covered"`
- **THEN** `usage` is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: Resolved profile bills $0.10 and 404 miss settles at zero
- **WHEN** `POST /tools/get_profile` returns a populated contributor card
- **THEN** `usage` is `{credits: {default: 0.1}, evidence: {RESULT: 1}}`
- **WHEN** `POST /tools/get_profile` returns HTTP 404 `{error: "contributor not in index"}`
- **THEN** `isProviderError` is true and `usage` is `{credits: {}, evidence: {}}`
