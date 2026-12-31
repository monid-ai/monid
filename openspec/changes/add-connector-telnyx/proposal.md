# Proposal: add-connector-telnyx

## Why

Telnyx Web Search (https://developers.telnyx.com/docs/web-search) is a
set of agent-grounding APIs behind a standard Telnyx API key: real-time
search (ranked results with a title, URL, description, and several page
snippets each), page contents for known URLs, and a research pipeline
that returns a synthesized answer with citations. It sits in the same
class as Exa, TinyFish, Keenable, and Search1API, and needs no new
engine capability.

Telnyx Embeddings (`POST /v2/ai/openai/embeddings`) is an
OpenAI-compatible embeddings API on the same key, with an English model
and two multilingual ones. It joins Octen as the catalog's second
`embeddings` connector.

Telnyx text-to-speech (https://developers.telnyx.com/docs/voice/tts)
runs on the same API key and base URL, and gives agents short spoken
audio from Telnyx's own Ultra voices and from partner voices (Inworld,
xAI) at per-character rates.

## What Changes

- **connectors/telnyx**: 5 endpoints, `Authorization: Bearer` auth,
  base `https://api.telnyx.com/v2`, 30 s provider timeouts:
  - `telnyx#web_search` (`POST /v2/web_search`): `query` required;
    `count` (1 to 100), `country`, `safesearch`, `freshness`,
    `include_domains` / `exclude_domains`, `livecrawl` optional. Strict
    body: the service silently ignores unknown keys, so a misspelled
    filter would otherwise return unfiltered results.
  - `telnyx#ai/openai/embeddings` (`POST /v2/ai/openai/embeddings`):
    `input` (one string, or an array of 1 to 128 strings) and `model`
    required, `model` narrowed to the three models
    `GET /v2/ai/openai/embeddings/models` returns (`thenlper/gte-large`,
    `intfloat/multilingual-e5-large`, `Qwen/Qwen3-Embedding-8B`);
    `encoding_format`, `dimensions` (1 to 4096), and `user` optional.
    Strict body: the service silently ignores unknown keys. The 128-item
    cap is a batch size tested live on all three models inside the 30 s
    timeout.
  - `telnyx#text-to-speech/speech` (`POST /v2/text-to-speech/speech`):
    `voice` (required at the binding) and `text` (1 to 500 characters);
    `language`, `disable_cache`, and `telnyx` (Ultra `voice_speed`,
    `volume`, `emotion`, `sampling_rate`) optional. `output_type` is
    pinned to `base64_output`, the one value that answers JSON
    (`{base64_audio}`); the default answers raw audio bytes. `voice`
    admits only `Telnyx.Ultra.*`, `Inworld.Max.*`, `Inworld.TTS2.*`,
    `Inworld.Mini.*`, and the five `XAI.*` voices.
  - `telnyx#web_search/contents` (`POST /v2/web_search/contents`):
    `urls` (1 to 20) required; `formats` (`html` / `markdown` /
    `metadata`, up to 3), `crawl_timeout` (1 to 60 s), `max_age`
    (integer >= 0 or null) optional, in a strict body. The 90 s
    timeouts let one URL use the full 60 s `crawl_timeout`.
  - `telnyx#web_search/research` (`POST /v2/web_search/research`):
    `query` (1 to 2000 characters) and `research_effort` (`lite` /
    `standard` / `deep`) required, `max_sources` (1 to 50) optional.
    ASYNC: `lifecycle.start` submits with `background: true` and
    `lifecycle.poll` reads `GET /v2/web_search/research/{task_id}` every
    5 s until `completed` or `failed` (10 min run budget), so no run
    holds the vendor's 120 s synchronous connection. The caller schema
    leaves out `background`. The endpoint has no stop because Telnyx has
    no cancel, and no public poll endpoint because the completed poll
    body is the whole answer.
- **One credit pool** `default` (US dollars). No `usage.consolidate`:
  responses carry no cost receipt, so the derived fold is the bill.
  - search: PER_CALL $0.005, from the published $5 per 1,000 calls on
    https://telnyx.com/products/web-search-api. The price is per call
    whatever `count` asks for.
  - contents: PER_UNIT `PAGE`, $0.001 per URL requested. Telnyx counts
    each URL sent, not each page returned, and counts nothing when the
    whole request fails, so a 2xx settles `urls.length` even when the
    service drops an unfetchable URL from `results`.
  - research: COMPOSITE of three PER_UNIT `RESULT` lines, `lite`
    $0.012, `standard` $0.05, `deep` $0.10 per request; estimate and
    evidence put a count of 1 on the line `research_effort` selects.
    Only a completed task with an answer bills.
  - Contents and research rates were supplied by Telnyx on 2026-12-09
    and are not yet in the pricing API or on the product page.
  - text-to-speech: COMPOSITE, one PER_UNIT CHARACTER line per Telnyx
    pricing row, the count routed by the `voice` prefix: Ultra
    $0.000032, Inworld Max (also TTS2) $0.00001, Inworld Mini
    $0.0000055, xAI ("Generative" row) $0.000045, each read from the
    live `GET /v2/pricing/products/voice-api` rows on 2026-12-09.
- **Embeddings billing**: a leaf PER_UNIT line in `TOKEN`s, 0.0000001
  per token, linear: $0.0001 per 1,000 tokens, the "Inference API -
  Large Embedding Model Usage" row of the live pricing API
  (`https://api.telnyx.com/v2/pricing/products/embeddings-api`). The
  connector applies that rate to all three public models. The estimate
  is the UTF-8 byte count of the inputs plus 3 per item (special
  tokens); the settle reads `usage.total_tokens`, with no consolidate
  because the response carries no dollar receipt.
- **Provider output hooks**: `fromResponse` unwraps the `{data: …}`
  envelope and passes a body without one through untouched
  (text-to-speech's `{base64_audio}`); `fromError` reads both error
  shapes (JSON:API `{errors: [{detail, title}]}` from the gateway on
  401 and from the TTS service on 400, search service
  `{error: {message}}` on 400 / 502 / 504), raw body kept under `raw`.
  The embeddings endpoint overrides `fromResponse` with the identity:
  its OpenAI body has a top-level `data` ARRAY of vectors that the
  unwrap would mistake for the envelope, dropping `model` and `usage`.
- Fixtures, RECORDED live unless named `synthetic-`. Each part adds the
  chains its endpoints replay:
  - part 1: an embeddings two-item batch, a single string with
    `dimensions`, and a 400 for an item past the 512-token context
    (2026-12-08); a 401 with a malformed key (2026-12-08), shared by
    every endpoint.
  - part 2: a happy Inworld Mini synthesis and a 400 for an unknown
    voice (2026-12-09).
  - part 3: a happy search and a 400 for `include_domains` plus
    `exclude_domains` in one request; a contents call where one of two
    URLs is dropped; a full lite research chain (submit, running,
    completed) (2026-12-08). Hand-built `synthetic-` chains cover the
    research branches that cannot be provoked on demand: a failed task,
    an expired task id (404 body recorded live), transient status reads,
    and a completed task without an answer.

## Delivery

Three stacked PRs, merged in order:

1. The provider and embeddings.
2. Text-to-speech.
3. The Web Search API: search, contents, and research. Telnyx will
   confirm on that PR when Web Search usage is metered, and it should
   merge only after that.

## Capabilities

- `telnyx-connector`.

## Non-goals

- Speech-to-text, `POST /v2/ai/audio/transcriptions`. The engine could
  send it (it accepts a JSON body with `file_url`); it follows once its
  per-minute rate is published in the pricing API.
- Text-to-speech voice families beyond Telnyx Ultra, Inworld, and xAI
  (Minimax, Google Gemini, Resemble, AWS, Azure, FishAudio, Bayan,
  Sukhan, KokoroTTS, Qwen3TTS, Soniox). They follow once their rates and
  output formats are confirmed for this endpoint.
- Streaming text-to-speech over WebSocket (`GET
  /v2/text-to-speech/speech`) and the voice list (`GET
  /v2/text-to-speech/voices`).
- Synchronous research (`background: false`): the async lifecycle
  covers every use of it without holding a connection for up to 120 s.
- A public `GET /v2/web_search/research/{task_id}` endpoint: the run's
  output already carries the completed answer, and task ids expire.

## Impact

New connector tree. No schema or engine contract change:
`ENGINE_VERSION` unchanged, no new `Unit`, preset, hook, or category
leaf (`web-search`, `news-search`, `web-scraping`, `agents`,
`embeddings`, and `speech` already exist; `TOKEN`, `PAGE`, and
`RESULT` are existing units).
