# Tasks: add-connector-skael

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, `https://api.skael.de`, 30 s / 120 s
      / 1 s timeouts, one `default` Skael credit pool, provider-level
      lifecycle (async submit with run-derived Idempotency-Key, long-poll
      read), receipt evidence + consolidate on `credits_cost`, fromError
- [x] 1.2 `endpoints/*/schema/inputs.ts`: strict body mirrors of the
      OpenAPI document; unavailable search filters and transport knobs
      left out
- [x] 1.3 `endpoints/*/endpoint.ts`: four POST enrichments, leaf PER_UNIT
      CREDIT models, `x-credits` estimates, cross-field rules in notes
- [x] 1.4 Provider-level synthetic fixture chains with
      `{{request.url}}` / `{{request.origin}}`, shaped on a live drill
      (2026-12-26)
- [x] 1.5 Tests: provenance and one shared lifecycle, wire (async body,
      bearer, Idempotency-Key, read URL), found / empty / not found
      settles, failed as 200 and as 422, validation error, 401,
      rate-limited read, idempotent replay, estimates, schema gates with
      passing twins, live gated on `liveSkip("skael")`
- [x] 1.6 `connectors/ids.lock.json`: the 4 skael ids
