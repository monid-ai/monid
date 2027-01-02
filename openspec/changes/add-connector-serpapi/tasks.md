# Tasks: add-connector-serpapi

## 1. Connector

- [x] 1.1 `provider.ts`: `https://serpapi.com`, inline `api_key` query
      auth, 30 s timeouts, one `default` pool ("SerpApi searches")
- [x] 1.2 `endpoints/search/schema/inputs.ts`: generic `queryParams`
      (`engine`, optional `q`/`output`/`no_cache`, scalar/array catchall)
- [x] 1.3 `endpoints/search/endpoint.ts`: `GET /search`, strip caller
      `api_key` (case-insensitive) and blank keys, default `source=monid`,
      flat `PER_CALL` (1 search)
- [x] 1.4 Provider-level fixtures (`synthetic-google-ok`,
      `synthetic-search-index-md`, `synthetic-search-empty`,
      `synthetic-bad-request`, `synthetic-unauthorized`)
- [x] 1.5 `endpoints/search/endpoint.test.ts`: provenance, wire auth &
      param forwarding, Google JSON, Search Index Markdown, empty 200,
      400/401, estimate, schema gate, live test gated on
      `liveSkip("serpapi")`
- [x] 1.6 `connectors/ids.lock.json`: `serpapi#search`
