# Tasks: add-connector-shapers

- [x] Author `connectors/shapers/provider.ts` with `X-API-Key` auth, `https://mcp.shapers.si`, US dollars credit pool, and `output.fromError`
- [x] Author `find-candidates`, `find-similar-projects`, and `get-profile` schemas, endpoints, synthetic fixtures, and endpoint tests
- [x] Author `connectors/shapers/provider.test.ts` rate table and provenance checks
- [x] Update `connectors/ids.lock.json` and run `deno task check`, `deno task test`, `deno task compiler:compile`, `deno task catalog inspect`, and `deno task engine:estimate`
