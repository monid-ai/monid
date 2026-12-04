# Tasks: add-connector-virlo

## 1. Drill the vendor surface

- [x] 1.1 Read the published OpenAPI (https://api.virlo.ai/openapi.json,
      2026-12-04) and the credit table (https://dev.virlo.ai/docs/credits)
- [x] 1.2 Pick seven synchronous, shared-data endpoints; leave out every
      per-account route (proposal Non-goals)

## 2. Author

- [x] 2.1 `connectors/virlo/provider.ts`: bearer auth, one credit pool
- [x] 2.2 Seven endpoints with strict input mirrors
- [x] 2.3 Search: `scope` fixed to `virlo_library` in `input.toRequest`;
      one-page estimate, 0|1 evidence on videos or slideshows
- [x] 2.4 Add the seven ids to `connectors/ids.lock.json`

## 3. Fixtures and tests

- [x] 3.1 Record nine live calls with a Virlo key
      (`VIRLO_CREDENTIALS_API_KEY`), trimmed by the recorder; balance
      checked before and after (135 credits, matching the rate table)
- [x] 3.2 `provider.test.ts`: rate table literals, one host and header,
      fn provenance, six flat replays, a zero-billed vendor 400, strict
      input refusals
- [x] 3.3 `endpoints/search-videos/endpoint.test.ts`: a charged page, a
      free empty page, the one-page estimate, refused account scopes
- [x] 3.4 `deno task check && deno task test` pass with no network
