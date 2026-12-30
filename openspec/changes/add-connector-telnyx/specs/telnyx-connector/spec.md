# telnyx-connector (delta)

## ADDED Requirements

### Requirement: Telnyx provider definition
The telnyx provider SHALL declare name `telnyx`, `request.baseUrl`
`https://api.telnyx.com/v2`, auth `presets.auth.bearer()`, timeouts
30 s / 30 s, one credit pool `default` ("US dollars"), and NO
`usage.consolidate`. Its `output.fromResponse` SHALL return the body's
`data` member when present and the body unchanged otherwise, and its
`output.fromError` SHALL return
`{message, raw}` with `message` taken from `errors[0].detail`, then
`errors[0].title`, then the first field of an `errors` map, then
`detail[0].msg`, then `error.message`.

#### Scenario: A 401 from the gateway is data, zero usage
- **WHEN** an endpoint is called with a malformed API key
- **THEN** the run completes as HTTP 401, `isProviderError` true, usage
  `{credits: {}, evidence: {}}`, and output `{message, raw}` where
  `message` is the gateway's `errors[0].detail`

### Requirement: Web search endpoint
The connector SHALL provide `POST /web_search` as `telnyx#web_search`,
categories `web-search` and `news-search`, with a strict body: `query`
required (1 to 2000 characters); `count` (integer 1 to 100), `country`
(2 characters), `safesearch` (`off` / `moderate` / `strict`),
`freshness` (up to 20 characters), `include_domains` and
`exclude_domains` (up to 50 strings each), and `livecrawl` (boolean)
optional. Usage SHALL be PER_CALL, 0.005 from pool `default`.

#### Scenario: A search bills one flat call
- **WHEN** `POST /web_search` returns 200 with results
- **THEN** usage is `{credits: {default: 0.005}, evidence: {CALL: 1}}`
- **AND** the output is the body's `data` payload, `results.web` first

#### Scenario: Conflicting domain filters bill nothing
- **WHEN** a request carries both `include_domains` and
  `exclude_domains`
- **THEN** the service answers 400, usage is zero, and `message` is the
  service's `error.message`

#### Scenario: An unknown key fails before the wire
- **WHEN** the body carries a key the schema does not declare, such as
  `include_domain`
- **THEN** the run fails INVALID_INPUT and no request is sent

### Requirement: Embeddings endpoint
The connector SHALL provide `POST /ai/openai/embeddings` as
`telnyx#ai/openai/embeddings`, category `embeddings`, with a strict
body: `input` (a string, or an array of 1 to 128 strings) and `model`
(`thenlper/gte-large`, `intfloat/multilingual-e5-large`, or
`Qwen/Qwen3-Embedding-8B`) required; `encoding_format` (`float` /
`base64`), `dimensions` (integer 1 to 4096), and `user` (string)
optional. Usage SHALL be PER_UNIT in `TOKEN`, `every` 1, 0.0000001 from
pool `default` per token, with no `usage.consolidate`. The estimate
SHALL count the UTF-8 bytes of every input string plus 3 per item, and
the evidence SHALL read `usage.total_tokens` from the response and
fail the run when it is absent. The endpoint's `output.fromResponse` SHALL return the response
body unchanged.

#### Scenario: A batch bills its total tokens and keeps the OpenAI body
- **WHEN** `POST /ai/openai/embeddings` returns 200 for a two-item
  `input` with `usage.total_tokens` 13
- **THEN** usage is `{credits: {default: 0.0000013}, evidence:
  {TOKEN: 13}}`
- **AND** the output is the whole body: `object`, `model`, the `data`
  array with one vector per item, and `usage`

#### Scenario: The estimate bounds the settle from the input size
- **WHEN** the input is `["solid-state battery suppliers", "lithium
  iron phosphate cells"]` (57 UTF-8 bytes, 2 items)
- **THEN** the estimate is `{TOKEN: 63}`

#### Scenario: An item past the model context bills nothing
- **WHEN** an `input` item exceeds the 512-token context of
  `thenlper/gte-large`
- **THEN** the gateway answers 400, usage is zero, and `message` is the
  gateway's `errors[0].detail`

#### Scenario: An unknown key or an oversized batch fails before the wire
- **WHEN** the body carries an undeclared key such as `dimension`, an
  empty `input` array, or more than 128 items
- **THEN** the run fails INVALID_INPUT and no request is sent

### Requirement: Text-to-speech endpoint
The connector SHALL provide `POST /text-to-speech/speech` as
`telnyx#text-to-speech/speech`, category `speech`, with a strict body:
`voice` required and matching
`^(Telnyx\.Ultra\.[^.\s]+|Inworld\.(Max|Mini)\.[^.\s]+)$`;
`text` required (1 to 500 characters); `language` (string),
`disable_cache` (boolean), and `telnyx` (strict: `voice_speed` 0.6 to
1.5, `volume` 0.5 to 2, `emotion` enum, `sampling_rate` 8000 / 16000 /
24000) optional; `output_type` the constant `base64_output`, defaulted
when omitted. Usage SHALL be COMPOSITE with three PER_UNIT CHARACTER
lines from pool `default`: `ultra_character` 0.000032,
`inworld_max_character` 0.00001, and `inworld_mini_character`
0.0000055. The estimate and the evidence
SHALL both count the Unicode code points of `text` onto the one line
the `voice` prefix selects (`Telnyx.Ultra.` to ultra, `Inworld.Mini.`
to inworld mini, `Inworld.Max.` to inworld max). A 200 without
`base64_audio` SHALL fail the run.

#### Scenario: A synthesis bills its characters on the voice's line
- **WHEN** `POST /text-to-speech/speech` returns 200 for voice
  `Inworld.Mini.Aanya` and the 23-character text "Your order has
  shipped."
- **THEN** usage evidence is `{inworld_mini_character: 23}` and credits
  are 23 x 0.0000055 from `default`
- **AND** the output is the response body `{base64_audio}` unchanged

#### Scenario: An unknown voice bills nothing
- **WHEN** the voice matches the pattern but names no voice
- **THEN** Telnyx answers 400, usage is zero, and `message` is the
  service's `errors[0].detail`

#### Scenario: A voice family without a confirmed rate fails before the wire
- **WHEN** `voice` names another family, such as
  `Minimax.speech-2.8-turbo.English_radiant_girl` or
  `Telnyx.KokoroTTS.af_alloy`
- **THEN** the run fails INVALID_INPUT and no request is sent

### Requirement: Contents endpoint
The connector SHALL provide `POST /web_search/contents` as
`telnyx#web_search/contents`, category `web-scraping`, timeouts 90 s /
90 s, with a strict body: `urls` required (1 to 20 http or https URLs); `formats`
(up to 3 of `html` / `markdown` / `metadata`), `crawl_timeout`
(integer 1 to 60), and `max_age` (integer >= 0 or null) optional.
Usage SHALL be PER_UNIT `PAGE` at 0.001 from pool `default`: the
estimate and the settle both count one page per requested URL, because
Telnyx bills each URL sent whether or not its page comes back.

#### Scenario: An unfetchable URL is dropped but still billed
- **WHEN** a request names two URLs and the service returns 200 with
  one result
- **THEN** usage is two `PAGE`s and the output is the body's `data`
  payload with one result

#### Scenario: An unknown key fails before the wire
- **WHEN** the body carries an undeclared key such as `format`
- **THEN** the run fails INVALID_INPUT and no request is sent

### Requirement: Research endpoint
The connector SHALL provide `POST /web_search/research` as
`telnyx#web_search/research`, categories `agents` and `web-search`,
with a strict body: `query` (1 to 2000 characters) and
`research_effort` (`lite` / `standard` / `deep`) required,
`max_sources` (integer 1 to 50) optional, and no `background` field.
It SHALL run as an async lifecycle with no stop: `lifecycle.start`
sends the caller's body plus `background: true` and parks on the
returned `task_id` (as `externalRunId`); `lifecycle.poll` reads
`GET {request.url}/{task_id}` every 5 s within a 600 s run budget. A
submit lost in transit, or a 2xx without a `task_id`, SHALL settle 502
at zero usage without submitting again.
Usage SHALL be COMPOSITE with PER_UNIT `RESULT` lines `lite`,
`standard`, and `deep` at 0.012, 0.05, and 0.10 from pool `default`;
estimate and evidence count 1 on the line `research_effort` selects.

#### Scenario: A completed task bills one answer on its effort line
- **WHEN** the poll reports `completed` with a non-empty `answer`
- **THEN** the run settles 200 with output equal to the task's `data`
  payload, and usage counts 1 on the requested effort's line

#### Scenario: A failed task bills nothing
- **WHEN** the poll reports `failed`
- **THEN** the run settles a synthesized 500 with `providerHttpStatus`
  200, zero usage, and `message` equal to the task's `error`

#### Scenario: A failed status read does not end the run
- **WHEN** the status read answers 408, 425, 429 or 5xx, or gets no
  answer because the connection failed or timed out
- **THEN** the run stays RUNNING on the same task and polls again after
  15 s, without submitting again

#### Scenario: An expired task id ends the run
- **WHEN** the status read answers 404
- **THEN** the run settles 404 at zero usage
