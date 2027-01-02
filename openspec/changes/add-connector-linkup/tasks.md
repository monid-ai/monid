# Tasks: add-connector-linkup

## 1. Vendor surface

- [x] 1.1 Read the published OpenAPI spec: base url, bearer auth, the
      `/v1/search`, `/v1/fetch` and `/v1/research` request bodies, the error
      body
- [x] 1.2 Read the rate card
      (https://docs.linkup.so/pages/documentation/platform/pricing):
      `depth` × `outputType` on search, `mode` × `renderJs` + `schema` on
      fetch, `reasoningDepth` on research

## 2. Connector

- [x] 2.1 `provider.ts`: bearer auth, `/v1` baseUrl, 90 s timeouts,
      US-dollar pool, `input.toRequest` (flags, nulls), one
      `lifecycle.start` (400 before the call, neutral 502, unusable 2xx)
- [x] 2.2 `search`: strict mirror, `depth`/`outputType` binding defaults,
      one line per price cell
- [x] 2.3 `fetch`: strict mirror, `mode`/`renderJs` binding defaults, one
      line per price cell + `structured_output`
- [x] 2.4 `research`: strict mirror, `reasoningDepth`/`outputType` binding
      defaults, one line per depth, `lifecycle.poll`
- [x] 2.5 Add the 3 ids to `connectors/ids.lock.json`

## 3. Fixtures and tests

- [x] 3.1 Record real search and fetch chains with `deno task record` and
      trim them; synthetic chains for the empty search, the target page that
      is a 404, and research
- [x] 3.2 Replay tests: every price cell, estimates, strict input, and in
      `provider.test.ts` the wire body, the 400s, the 502s, the poll cadence
      and interning
- [x] 3.3 Live tests gated on `LINKUP_API_KEY`
- [x] 3.4 `deno task check && deno task test` pass with no network
- [ ] 3.5 Record a real `research` chain with a key and replace the
      synthetic one
