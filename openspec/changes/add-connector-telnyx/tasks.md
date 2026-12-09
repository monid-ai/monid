# Tasks: add-connector-telnyx

Delivered as three stacked PRs: part 1 is the provider and embeddings,
part 2 adds text-to-speech, and part 3 adds the Web Search API (search,
contents, research).

## 1. Provider (part 1)

- [x] 1.1 provider.ts: bearer auth, baseUrl, 30 s timeouts, one
      `default` pool in US dollars, no consolidate
- [x] 1.2 output.fromResponse unwraps `data`; output.fromError reads the
      gateway and service error envelopes
- [x] 1.3 Provenance test: every endpoint shares the provider's
      `fromError`, and only embeddings overrides `fromResponse`

## 2. Embeddings (part 1)

- [x] 2.1 embeddings: POST /v2/ai/openai/embeddings, strict body
      mirrored from the Telnyx OpenAPI `OpenAIEmbeddingRequest`, `model`
      enum from the live models list, batch cap of 128 tested live,
      `embeddings` category, PER_UNIT TOKEN at 0.0000001 linear,
      byte-count estimate plus 3 per item, settle from
      `usage.total_tokens`, identity `fromResponse` override, notes for
      `dimensions` support, the 512-token context, and batch latency
- [x] 2.2 Recorded batch, dimensions, context-length, and 401 chains;
      tests for the rate card, full-body output, settle from
      `usage.total_tokens`, estimate arithmetic, 401 and 400 at zero
      usage, schema bounds with passing near-twins, and a live batch

## 3. Text-to-speech (part 2) (next PR)

- [ ] 3.1 text-to-speech: POST /v2/text-to-speech/speech, strict body
      mirrored from the Telnyx OpenAPI `generateSpeech` subset, voice
      pattern limited to families with a confirmed pricing-API row,
      `output_type` pinned to `base64_output`, COMPOSITE
      per-character lines routed by voice prefix
- [ ] 3.2 Recorded happy (Inworld Mini) and 400 (unknown voice)
      chains; tests for the rate card, happy settle and passthrough,
      per-family line routing, code-point counting, 400 and 401 at zero
      usage, unpriced families and bounds rejected with passing
      near-twins, live gated on TELNYX_API_KEY

## 4. Web Search API (part 3) (next PR)

- [ ] 4.1 web-search: POST /v2/web_search, strict body mirrored from the
      Telnyx OpenAPI `WebSearchRequest`, web-search + news-search,
      PER_CALL $0.005, notes for the domain-filter conflict, absent
      `news`, and livecrawl timeouts
- [ ] 4.2 contents: POST /v2/web_search/contents, strict body mirrored
      from `ContentsRequest`, web-scraping, PER_UNIT PAGE at $0.001 per
      requested URL (estimate and settle both count `urls`), 90 s
      timeouts
- [ ] 4.3 research: POST /v2/web_search/research as an async lifecycle
      (start with `background: true`, poll the task, no stop), strict
      body mirrored from `ResearchRequest` with `background` omitted and
      `research_effort` required, agents + web-search, three PER_UNIT
      RESULT lines selected by `research_effort` (lite $0.012,
      standard $0.05, deep $0.10)
- [ ] 4.4 Recorded search happy and 400 (domain-filter conflict),
      contents (one URL dropped), and lite research chains; synthetic
      research chains for a failed task, an expired task id, transient
      status reads, and a completed task without an answer
- [ ] 4.5 Tests: rate cards, happy settles and unwrap, error
      envelopes at zero usage, estimates per effort, the research submit
      carries `background: true`, every lifecycle branch settles as
      expected, schema bounds with passing near-twins, live gated on
      TELNYX_API_KEY

## 5. Wiring + docs

- [x] 5.1 OpenSpec proposal and spec for the whole connector
- [x] 5.2 ids.lock.json updated with this part's endpoint ids
- [x] 5.3 Verify: fmt, lint, check, test, ids:check, version:check
