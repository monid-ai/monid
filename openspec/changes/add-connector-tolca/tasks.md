# Tasks: add-connector-tolca

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI (`https://tolca.tonbot.ca/openapi.json`,
      2026-12-01): request bodies and list prices of the four routes
- [x] 1.2 Confirm the partner twin: `POST /partner/v1/<service>` with
      `x-tolca-partner-key`; 401 on an invalid or expired key, 429 past
      the key's daily quota

## 2. Connector

- [x] 2.1 `connectors/tolca/provider.ts`: base URL, header auth, timeouts,
      `default` pool in US dollars
- [x] 2.2 Four endpoints with their mirrors, `endpoint:` pinned to the
      public path, flat `PER_CALL` at list price
- [x] 2.3 New leaf `compliance-screening` in `connectors/categories.ts`

## 3. Fixtures and tests

- [x] 3.1 Record 6 chains against the live partner route (2026-12-02),
      trimmed and scrubbed
- [x] 3.2 `connectors/tolca/connector.test.ts`: catalog shape, list-price
      settle on every happy chain, block vs allow, 401 zero usage,
      INVALID_INPUT gates, live test gated on `TOLCA_API_KEY`
- [x] 3.3 `deno task check && deno task test` clean

## 4. Hosted (Monid side)

- [ ] 4.1 A reseller key issued by Tolca, set as
      `TOLCA_CREDENTIALS_API_KEY`
- [ ] 4.2 Reseller rate and monthly invoicing agreed with Tolca
