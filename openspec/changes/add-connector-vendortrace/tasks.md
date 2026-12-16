# Tasks: add-connector-vendortrace

## 1. Provider + schemas

- [x] 1.1 provider.ts: bearer auth, baseUrl, one `default` pool
      ("US dollars"), provider-level PER_UNIT RESULT 0.02, estimate /
      evidence / consolidate on the API's receipt
- [x] 1.2 schema/discovery.ts: the filters discover and count share

## 2. Endpoints (6)

- [x] 2.1 stack: GET /v1/stack, strict queryParams, `topics` object
      sent as JSON text by `input.toRequest`, PER_UNIT RESULT 0.0005,
      60 s timeouts
- [x] 2.2 changes: GET /v1/changes, inherits the $0.02 page
- [x] 2.3 discover: GET /v1/discover, inherits the $0.02 page
- [x] 2.4 count: GET /v1/discover/count, FREE
- [x] 2.5 funding: GET /v1/funding, inherits the $0.02 page
- [x] 2.6 launches: GET /v1/launches, inherits the $0.02 page

## 3. Fixtures + tests

- [x] 3.1 Synthetic fixtures: bodies serialized by the VendorTrace API
      from a stubbed lookup, trimmed; the 401 body is the real one
- [x] 3.2 Tests: rate card + pool + wire form, complete / partial /
      unresolved / repeat / empty page, 401 / 402 / 422, schema gates
      at and past every topic limit, a 200 without a receipt,
      estimates, live on all six gated on
      VENDORTRACE_CREDENTIALS_API_KEY (shape only; the paid ones cost
      their normal price per call)
- [ ] 3.3 Replace the synthetic fixtures via `deno task record` when
      VENDORTRACE_CREDENTIALS_API_KEY exists (a recorded complete
      stack lookup costs $0.0005; a recorded page costs $0.02)

## 4. Wiring + docs

- [x] 4.1 OpenSpec proposal / spec
- [ ] 4.2 Add the six `vendortrace#...` ids to
      `connectors/ids.lock.json`
- [x] 4.3 Verify: fmt · lint · check · test · compile · catalog smoke
