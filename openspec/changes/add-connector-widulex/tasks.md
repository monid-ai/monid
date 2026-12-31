# Tasks: add-connector-widulex

## 1. Drill the MCP surface

- [x] 1.1 Capture `tools/list` from `https://mcp.widulex.xyz/mcp`; confirm the
      server is stateless and answers `tools/call` directly with JSON
- [x] 1.2 Confirm each tool's input schema, defaults and bounds from the live
      `tools/list` response
- [x] 1.3 Confirm the result envelope: `result.content[0].text` is the
      dashboard JSON; tool failures return HTTP 200 with `isError: true`

## 2. Provider

- [x] 2.1 `provider.ts`: no credential shape (identity injector), base URL
      `https://mcp.widulex.xyz`, USD credit pool, flat `PER_CALL` $0.02,
      `output.fromResponse` that parses `result.content[0].text`
- [x] 2.2 `provider.ts`: stateless `lifecycle.start` — one POST of the built
      JSON-RPC envelope; maps JSON-RPC `error` and `result.isError: true` to a
      synthesized 502 (`providerHttpStatus` kept) so failures bill zero;
      `output.fromError` exposes `{message, raw}`
- [x] 2.3 `schema/common.ts`: shared `zSaeroWindow`, `zSaeroTier`,
      `zSaeroBasis`, `zMetricWindow` mirrors

## 3. Endpoints (11)

- [x] 3.1 `saero-statistics`, `saero-top-positions`, `saero-position`,
      `saero-top-owners`
- [x] 3.2 `metric-summary`, `metric-top-lps`, `metric-address`,
      `metric-pool`
- [x] 3.3 `perpcity-summary`, `perpcity-daily`, `perpcity-markets`
- [x] 3.4 `perpcity_daily.from`/`to` mirror `z.iso.date()`; every optional
      field describes before `.optional()` so the binding keeps descriptions

## 4. Fixtures + tests

- [x] 4.1 Record live responses for all 11 endpoints
- [x] 4.2 Hand-minimize into provider-level fixtures (arrays capped at 2,
      URLs bound as `{{request.url}}`, request bodies show the defaulted
      arguments)
- [x] 4.3 `provider.test.ts`: catalog identities, empty credentials, flat
      $0.02 estimates, shared lifecycle, description gates, outbound JSON-RPC
      body equals each fixture request, JSON-RPC error is zero-billed
- [x] 4.4 `endpoints/<e>/endpoint.test.ts` for all 11: happy deep-equal to the
      fixture payload, `isError` provider error with zero usage, schema gate
      with a passing near twin, live check gated on `WIDULEX_API_KEY`
- [x] 4.5 `deno task check`, `deno task ids:check`, and
      `deno test connectors/widulex` pass
