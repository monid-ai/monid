# Tasks: add-connector-anubis

## 1. Connector

- [x] 1.1 `provider.ts`: bearer auth, `https://api.anubisrouter.com`,
      US-dollar credit pool, `consolidate` plucking `usage.cost`,
      provider-level `fromError` (`error.message`)
- [x] 1.2 `chat-completions`: strict OpenAI-shaped body, `model` /
      `messages` / `max_tokens` required at the binding, `stream: false`
      forced in `toRequest`
- [x] 1.3 Nano-dollar `PER_UNIT · CREDIT` card, `evidence` from
      `usage.cost`, ceiling `estimate`
- [x] 1.4 `lifecycle.start`: a 2xx without a cost receipt becomes a
      zero-billed 502
- [x] 1.5 `models`: FREE `GET /v1/models`
- [x] 1.6 `llm` leaf in `connectors/categories.ts`; ids in
      `connectors/ids.lock.json`
- [x] 1.7 Synthetic fixtures + replay, wire, estimate, schema-gate and
      gated-live tests
- [ ] 1.8 Record real fixtures with a production key (`deno task record`)
      and drop the `synthetic-` prefix
