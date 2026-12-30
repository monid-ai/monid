# Tasks: add-connector-tickerlayer

## 1. Read the vendor surface

- [x] 1.1 Routes, parameters and prices from the live
      https://x402.tickerlayer.com/catalog and
      https://tickerlayer.com/ai/x402 (2026-12-30)
- [x] 1.2 Every endpoint called unpaid, and the bars at each price step: 56
      challenges, each amount equal to the table in `provider.test.ts`

## 2. Provider, schemas, endpoints

- [x] 2.1 provider.ts: empty credential shape, one US dollar pool,
      `output.fromError`
- [x] 2.2 schema/common.ts, and schema/bars.ts for the shared bars binding
- [x] 2.3 26 endpoint defs
- [x] 2.4 Leaves `forex`, `commodities` and `macro` in categories.ts

## 3. Fixtures and tests

- [x] 3.1 The 402 recorded with `deno task record`
- [x] 3.2 Happy bodies are `synthetic-`: the answers of the same resources on
      the vendor's REST API (2026-12-30), not paid x402 responses
- [x] 3.3 endpoint.test.ts for each of the 26 (whole usage, unpaid 402, input
      gate, price steps for bars); provider.test.ts holds the rate table, the
      shared hooks and the error words
- [ ] 3.4 Replace the happy fixtures with recordings once a transport can pay

## 4. Wiring

- [x] 4.1 `deno task ids:check --update`
- [x] 4.2 fmt, lint, check, ids:check, version:check, test
- [ ] 4.3 Hosted payment over x402. The sandbox
      https://x402-testnet.tickerlayer.com serves the same paths and prices
      for test USDC on Base Sepolia
