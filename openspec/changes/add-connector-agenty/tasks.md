# Tasks: add-connector-agenty

## 1. Provider

- [x] 1.1 `schema/common.ts`: `zPageUrl`, `navigationFields` (`waitFor`,
      `goToOptions`, `userAgent`, `viewport`, `proxy`)
- [x] 1.2 `provider.ts`: meta + 2 shared notes, Bearer auth, baseUrl,
      timeouts 90s, `default` credit pool, `output.fromError`
      (`{message, raw}`)

## 2. Endpoints (7)

- [x] 2.1 `markdown`, `content`, `links` — PER_CALL 5 (browser render)
- [x] 2.2 `scrape` — COMPOSITE `page` 1 + `browser_render` 4, input-gated
      estimate/evidence; `fields` required at the binding
- [x] 2.3 `sitemap`, `redirects` — PER_CALL 1 (plain fetch)
- [x] 2.4 `emails` — PER_UNIT·PAGE 1, counted from `urls` (1 to 10)

## 3. Identity

- [x] 3.1 `connectors/ids.lock.json`: the seven `agenty#<path>` ids

## 4. Fixtures (synthetic)

- [x] 4.1 Provider-level `fixtures/`: one happy chain per endpoint (plus
      `links` with details) and `synthetic-provider-error` (400
      `{message}`), bound via `{{request.url}}`

## 5. Tests

- [x] 5.1 `provider.test.ts`: literal rate table whose key set equals the
      seven ids; every happy run settles its row and relays the body;
      every estimate equals its settle; provider error digested and
      zero-billed on every endpoint; message-less error body; schema gates
      (empty body, unknown key, schemeless URL); live gated on
      `AGENTY_API_KEY`
- [x] 5.2 `scrape`: browser default, `render: false` at 1 credit, proxy
      forces the browser rate, field gates with passing near-twins
- [x] 5.3 `emails`: per-URL settle with a failed page, estimate 1..10,
      gates
- [x] 5.4 `links`: details shape at the same rate, closed `filter`
- [x] 5.5 Verify: fmt · lint · check · test · double-compile ·
      version:check

## 6. Follow-ups (not in this change)

- [ ] 6.1 With an Agenty key: `deno task record` the happy and error chains
      and replace the `synthetic-*` files
- [ ] 6.2 `screenshot` / `pdf` with `responseType: "url"` (5 credits each)
- [ ] 6.3 Scraping agents, jobs, and datasets (stateful; async lifecycle)
