# Tasks: add-connector-anymailfinder

## 1. Connector

- [x] 1.1 `provider.ts`: raw `Authorization` header auth,
      `https://api.anymailfinder.com/v5.1`, one credits pool, provider
      `consolidate` that removes `$.credits_charged` and claims it on a
      billed answer above 0 (`verify-email` overrides it for `invalid`),
      provider `lifecycle.start` (401/402 → 503 `provider_unavailable`,
      ERROR log), provider-level `fromError` (`message`, `error`), 90 s
      request and run timeouts (reverse lookup's; the finds and verify set
      their own)
- [x] 1.2 `schema/common.ts`: shared `domain` / `company_name`
- [x] 1.3 Endpoint defs + strict per-endpoint input schemas with the
      vendor's identification rules as unions
- [x] 1.4 Synthetic fixtures (shapes from live v5.1 responses)
- [x] 1.5 Replay + schema-gate + gated-live tests per endpoint; provider
      rate table and fn-provenance tests
- [x] 1.6 `connectors/ids.lock.json` updated
- [ ] 1.7 Maintainer live run with a test credential (`deno task test:live`)

## 2. Match the hosted integration

- [x] 2.1 `reverse-email-lookup` (2 credits when the person is found):
      def, strict schema, synthetic fixtures, tests, lock entry
- [x] 2.2 Every endpoint's evidence bills found results only, and nothing
      on a receipt of 0; verify bills `valid` and `invalid`, not `risky`;
      only a billed answer's receipt is the claim
- [x] 2.3 Display names, summaries, descriptions, notes and field
      descriptions as the hosted integration states them
- [x] 2.4 Provider tests: every billing row per endpoint (found, miss with
      any receipt, repeat, missing receipt, a receipt off the card settled
      with a mismatch), 401 and 402 neutral with an ERROR log, other errors
      passed through, the request sent
- [x] 2.5 The finds and verify at 180 s request / 190 s run, still
      synchronous; reverse lookup on the provider's 90 s; the four
      descriptions say a slow lookup can take up to 3 minutes; a provider
      test pins both
