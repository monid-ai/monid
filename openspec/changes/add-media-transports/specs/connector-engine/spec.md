# connector-engine (delta)

## MODIFIED Requirements

### Requirement: The transport port carries bodies and responses faithfully
`PreparedRequest.body` SHALL be a `RequestBody` union — `json`
(`{kind:"json", value, inline?}`), `multipart` (`{kind:"multipart", parts}`) or
`binary` (`{kind:"binary", source}`) — and the TRANSPORT SHALL materialize it on
the wire (multipart bytes, fetched file parts, base64 inlining). Fetching a
media URL is IO and therefore happens inside the port, never in the pipeline.

`TransportResponse` SHALL carry `bytes` for a non-textual response and `body`
for a textual one. A response with no content type SHALL be read as text, exactly
as before.

#### Scenario: multipart request
- **WHEN** a doc declares `encoding: "multipart"` with a media source
- **THEN** the transport issues one `multipart/form-data` request whose file part holds the fetched bytes

#### Scenario: binary response
- **WHEN** the vendor answers `audio/mpeg`
- **THEN** `TransportResponse.bytes` holds the bytes and `body` is empty

#### Scenario: no content type
- **WHEN** the vendor answers with no content type
- **THEN** the body is read as text and JSON-sniffed, as before

## ADDED Requirements

### Requirement: One URL relay guard and cap
Every media fetch SHALL pass ONE guard: the scheme is `https`, the URL carries no
credentials, the host is not localhost/private/loopback/link-local/metadata, a
3xx is refused (never followed), and the received byte count may not exceed
`schema.media_max_bytes` (checked on `content-length` and on the streamed read).
Violations SHALL throw `MEDIA_URL_REJECTED` / `MEDIA_TOO_LARGE`, both
non-retriable.

#### Scenario: http URL
- **WHEN** a media source is `http://example.test/a.png`
- **THEN** the run fails MEDIA_URL_REJECTED

#### Scenario: redirect
- **WHEN** the media URL answers 302
- **THEN** the run fails MEDIA_URL_REJECTED and the target is never fetched

#### Scenario: over the cap
- **WHEN** the media URL answers 30 MiB
- **THEN** the run fails MEDIA_TOO_LARGE

### Requirement: The media descriptor is the presentation of bytes
Binaries SHALL be presented as `{ "$media": { contentType, byteLength, base64?,
url? } }` to hooks and to run output. `base64` SHALL be present only when the
bytes fit `schema.media_inline_max_bytes`.

#### Scenario: small audio
- **WHEN** a 4 KiB MP3 arrives and no artifact port is bound
- **THEN** the run output is the descriptor with `base64` set and no `url`

### Requirement: The artifact port offloads large outputs
When `EngineCtx.artifacts` is bound, every binary output and every declared
`output.media` path SHALL be offloaded through it and the descriptor SHALL carry
the returned URL, with `base64` dropped above the inline cap. With no port, bytes
above the inline cap SHALL fail closed as `ARTIFACTS_UNAVAILABLE`.

#### Scenario: offloaded
- **WHEN** a bound artifact port returns a URL for an 8 MiB video
- **THEN** the descriptor carries `url`, `byteLength`, and no `base64`

#### Scenario: unbound port, over the inline cap
- **WHEN** 8 MiB arrive and no artifact port is bound
- **THEN** the run fails ARTIFACTS_UNAVAILABLE

### Requirement: Embedded base64 is lifted at settle
For each `output.media` path, the engine SHALL decode the base64 value and
replace it with a descriptor AFTER `usage.consolidate` and BEFORE
`output.fromResponse`. An absent or non-string value SHALL be left untouched.

#### Scenario: gemini-shaped payload
- **WHEN** the vendor returns `{video: {data: "<base64>"}}` and the doc declares `$.video.data`
- **THEN** the output carries a descriptor at `$.video.data` and the rest of the payload is untouched

### Requirement: fetchInput and artifacts on the lifecycle family
`utils.fetchInput(url, {maxBytes})` SHALL return `{contentType, base64,
byteLength}` through the same guard and cap (a `maxBytes` narrows, never widens),
and `utils.artifacts.put(bytes, contentType)` SHALL offload through the host port.
A host without a port SHALL present a stub that throws `ARTIFACTS_UNAVAILABLE`.

#### Scenario: fn reads a caller URL
- **WHEN** a lifecycle fn calls `utils.fetchInput` on a public PDF
- **THEN** it gets base64 + contentType and can pass the base64 to `utils.artifacts.put`
