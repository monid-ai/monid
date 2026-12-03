# Tasks: add-connector-perplexity

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, `https://api.perplexity.ai`, 30 s
      timeouts, one `default` US dollar pool, no consolidate
- [x] 1.2 `endpoints/search/schema/inputs.ts`: strict Search API body
      mirror (including `max_tokens_per_page`, `latitude` and `longitude`;
      `people` and undocumented `max_tokens` left out), date-time
      `snapshot_as_of`, two-letter codes, bounded date pattern, empty
      strict `queryParams`
- [x] 1.3 `endpoints/search/endpoint.ts`: `POST /search`, `web-search`;
      COMPOSITE `web` / `fast` keyed by `search_type`, empty results
      bill 0
- [x] 1.4 Fixtures recorded with a vendor key (`deno task record`,
      trimmed) and one recorded 401; provider-level chains with
      `{{request.url}}`
- [x] 1.5 Tests: provenance, wire body and auth, happy / fast / query
      array / empty / 401, estimate per type, schema gates with
      near-twins (formats, query parameter refused before the wire), live
      gated on `liveSkip("perplexity")`
- [x] 1.6 `connectors/ids.lock.json`: `perplexity#search`
