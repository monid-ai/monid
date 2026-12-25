# Tasks: add-connector-leadiq

## 1. Connector

- [x] 1.1 `provider.ts`: `X-API-Key` header auth, base URL, three
      data-point pools, provider `fromError`, timeouts
- [x] 1.2 `schema/person-clue.ts`: the strict person clue shared by the
      two find endpoints
- [x] 1.3 Four endpoint defs: `emails/find`, `phones/find`,
      `emails/verify`, `credits`
- [x] 1.4 Fixtures: recorded and hand-minimized happy chains, synthetic
      miss and provider-error chains
- [x] 1.5 Per endpoint: happy replay, provider-error replay, schema gate
      with a passing near-twin, gated live test; `connector.test.ts` for
      provenance and pools
- [x] 1.6 `connectors/ids.lock.json` updated with the four ids
- [x] 1.7 `deno task check && deno task ids:check && deno task test` pass
      with no network
- [x] 1.8 Live run of the free paths (`credits`, a miss on both find
      endpoints) and one recording of each charged path

## 2. Automated review, round 1

- [x] 2.1 Live tests assert shape: `found: false` on both find misses, the
      balance and price-list shape on `credits`
- [x] 2.2 `credits` schema gate: a body or a query parameter is rejected,
      no input passes
- [x] 2.3 `emails/verify`: passing near-twins at 1 and 10 addresses, and a
      gated live test (spends one verification)
- [x] 2.4 This proposal, spec and tasks
- [x] 2.5 Ambiguous clues on the find endpoints: the vendor changed the
      API so that `found: false` is never charged (see the proposal's
      "Ambiguous clues"); notes and descriptions say a clue that matches
      several people answers the best match
