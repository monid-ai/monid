# Proposal: add-telnyx-decision-models

## Why

Telnyx Decision Models
(https://developers.telnyx.com/docs/inference/decision-models) answer typed
questions about a text: yes/no, pick one, or a score. They run on the API
key and base URL the telnyx connector already uses, answer in one JSON
call, and report the billed token count in the response.

## What Changes

- **connectors/telnyx/endpoints/decision**: add
  `telnyx#ai/typesafe/v1/systemone` (`POST /v2/ai/typesafe/v1/systemone`),
  category `decision-models`. Strict body mirrored from the Telnyx OpenAPI
  spec: `state` (text, object or array) and `questions` (1 to 64, each
  `noul`, `choice` or `score`) required, `model` optional.
- **`model` sets the price**, so the binding defaults it to
  `telnyx/decision-flash` and always sends it. The service answered a
  request without a model, or with a name it does not know, on Pro (checked
  live 2026-12-30).
- **Rate card**: COMPOSITE of two PER_UNIT `TOKEN` lines from the live
  `GET /v2/pricing/products/inference` rows (read 2026-12-30):
  `flash_token` $0.000035 and `pro_token` $0.0002 per 1K input tokens.
  Cached input has the same rate and output is $0. The rows start at
  100,000 tokens, after a free allowance on the Telnyx account; the
  connector counts every token at the paid rate.
- **Settle** reads `usage.input_tokens` and `model` from the response. A 200
  without answers, a token count, or a model with a rate fails the run.
- **Estimate** is a ceiling: UTF-8 bytes of `state` and the question for
  each question, capped at the model's context. It was at or above the
  billed count on all 109 live requests it was checked against.
- **connectors/telnyx/provider.ts**: the meta names the endpoint. The 30 s
  timeouts stay: the slowest of the live requests, 7.8M input tokens on Pro,
  took 13.4 s.
- Fixtures, recorded live 2026-12-30: one question of each type on Flash,
  one question on Pro, and a 422 past the Flash context.

## Non-goals

- Image and audio input: the service reads text only.

## Impact

- New endpoint `telnyx#ai/typesafe/v1/systemone`. Additive.
- No engine, schema or compiler change, and no new category or unit.
