# Tasks: add-connector-widulex

## 1. Drill the MCP surface

- [x] 1.1 Capture `tools/list` from `https://mcp.widulex.xyz/mcp`; confirm the
      server is stateless and answers `tools/call` directly with JSON
- [x] 1.2 Confirm each tool's input schema, defaults and bounds from the live
      `tools/list` response
- [x] 1.3 Confirm the result envelope: `result.content[0].text` is the
      dashboard JSON; tool failures return plain error text with `isError`

## 2. Provider

- [x] 2.1 `provider.ts`: no credential shape (identity injector), base URL
      `https://mcp.widulex.xyz`, USD credit pool, flat `PER_CALL` $0.02,
      `output.fromResponse` that parses `result.content[0].text`
- [x] 2.2 `schema/common.ts`: shared `zSaeroWindow`, `zSaeroTier`,
      `zSaeroBasis`, `zMetricWindow` mirrors

## 3. Endpoints (11)

- [x] 3.1 `saero-statistics`, `saero-top-positions`, `saero-position`,
      `saero-top-owners`
- [x] 3.2 `metric-summary`, `metric-top-lps`, `metric-address`,
      `metric-pool`
- [x] 3.3 `perpcity-summary`, `perpcity-daily`, `perpcity-markets`

## 4. Fixtures + tests

- [x] 4.1 Record live responses for all 11 endpoints
- [x] 4.2 Hand-minimize into provider-level fixtures (arrays capped at 2,
      request bodies show the defaulted arguments)
- [x] 4.3 `provider.test.ts`: replay all 11 endpoints, assert $0.02 billing,
      parsed output, required-argument and enum/bounds validation
- [x] 4.4 `deno task check`, `deno task ids:check --update`, and
      `deno test connectors/widulex/provider.test.ts` pass
