# Proposal: add-telnyx-speech-to-text

## Why

Telnyx transcribes audio files with Whisper models on the API key and base
URL the telnyx connector already uses. The engine sends JSON, and the
endpoint takes a JSON body with a link to the file, so it needs no file
upload.

## What Changes

- **connectors/telnyx/endpoints/speech-to-text**: add
  `telnyx#ai/audio/transcriptions` (`POST /v2/ai/audio/transcriptions`),
  category `speech`. Strict body: `file_url` (http or https) and `model`
  (`distil-whisper/distil-large-v2` or `openai/whisper-large-v3-turbo`)
  required, `language` (two letters) optional. `response_format` is pinned
  to `verbose_json`, the format that reports `duration`.
- **Two live behaviors the public OpenAPI spec does not show**: it lists
  only a multipart body, and says Whisper turbo returns no `duration`. JSON
  with `file_url` worked on both models, and both returned `duration`
  (checked live 2026-12-30). If `duration` goes missing the run fails.
- **Rate card**: PER_UNIT `SECOND` at $0.00005, which is $0.003 per minute,
  from the "Inference speech to text using a large model tier from a file
  source" row of the live `GET /v2/pricing/products/voice-ai` (read
  2026-12-30). The row does not name its models. Telnyx's usage records for
  both models show the large tier, this rate and whole seconds. The row
  starts after 60 free minutes on the Telnyx account; the connector counts
  every second at the paid rate.
- **Settle** rounds `duration` to the nearest second, as the usage records
  do.
- **Estimate** reserves 7,200 seconds ($0.36): the length is unknown before
  the run, and 2 hours is about what the time budget can carry on the
  slower model.
- **Timeouts** are 300 s for this endpoint. A 70-minute recording took 171 s
  on Whisper turbo and 89 s on Distil-Whisper.
- Fixtures, recorded live 2026-12-30: one recording on each model, and a
  400 for a link that redirects.

## Non-goals

- File upload (`file`), which needs multipart support in the engine.
- The other models the endpoint accepts (Deepgram, Parakeet, Omi Health,
  Reson8, Fish Audio). Their options and output differ per model.

## Impact

- New endpoint `telnyx#ai/audio/transcriptions`. Additive.
- No engine, schema or compiler change, and no new category or unit.
