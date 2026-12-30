# Proposal: add-connector-anubis

## Why

[Anubis Router](https://anubisrouter.com) is an LLM gateway: one
OpenAI-compatible chat-completions API in front of 100+ models (Claude,
GPT, Gemini, DeepSeek, Kimi, Qwen, GLM, Grok, MiniMax and more), with
automatic fallback between suppliers of the same model. Submitted by the
vendor. For an agent on Monid it is a tool like any other: hand a
sub-task to a cheaper model, get a second opinion from a stronger one,
or compare answers across labs, without a separate account per lab.

The catalog has no language-model inference yet, so this change also
adds the `llm` leaf category.

## What Changes

- **connectors/anubis**: provider (`presets.auth.bearer()` on
  `https://api.anubisrouter.com`, the standard `{apiKey}` credential) +
  2 endpoints:
  - `anubis#v1/chat/completions`: `POST /v1/chat/completions`, any model
    id. `model`, `messages` and `max_tokens` are required at the binding;
    the body is otherwise a strict mirror of the OpenAI fields an agent
    needs (sampling, stop, seed, penalties, `reasoning_effort`,
    `response_format`, `tools`, `tool_choice`, image parts). The
    connector always sends `stream: false`.
  - `anubis#v1/models`: `GET /v1/models`, FREE: the ids the key can
    call, with per-model pricing, context and capability labels.
- **Billing from the vendor's meter (D27)**: prices differ per model and
  mix per-token, per-request and free models, so a pinned per-model card
  would drift weekly. Anubis returns `usage.cost` on every non-streamed
  chat completion of a prepaid key: the exact USD debited for the call,
  supplier fallback included. The provider `consolidate` plucks it out of
  the payload as the `default` (US dollars) claim. The chat endpoint's
  rate card states the same meter as a leaf `PER_UNIT · CREDIT` at
  $0.000000001 per credit (one nano-dollar), and `evidence` counts
  `round(cost × 1e9)`, so the derived fold agrees with the claim and no
  `mismatch` rides out.
- **No free successes**: the chat endpoint's `lifecycle.start` relays the
  call and turns a 2xx without a numeric, non-negative `usage.cost` (a key
  without a prepaid USD balance) into a zero-billed 502
  `missing_cost_receipt`.
- **Estimate is a ceiling**: `max(120 000 000, promptBytes × 3 500 +
  max_tokens × 15 000)` nano-dollars, i.e. the larger of the highest
  per-request price ($0.12) and the highest token rates ($3.50/M in,
  $15/M out, December 2026) with one token per UTF-8 byte of `messages`, `tools` and
  `response_format`.
  Documented in `notes`.
- **connectors/categories.ts**: new leaf `llm` ("LLM Inference").
- **connectors/ids.lock.json**: the two new ids.
- **Fixtures**: synthetic (`synthetic-` prefix) until recorded with a
  production key: priced success, free model, missing receipt, provider
  error, models list.

## Capabilities

- `anubis-connector`.

## Non-goals

- Streaming (`stream: true`): the cost receipt rides on the whole JSON
  response.
- `/v1/messages` and `/v1/responses` (the Anthropic and Responses
  flavors of the same gateway): one chat surface is enough for agents.
- Anubis' Claude subscription plans: a separate product with its own
  keys, not part of the gateway.

## Impact

New connector tree and one new category leaf; no schema, engine or
compiler changes. The engine version stays.
