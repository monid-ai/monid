# connector-schema (delta)

## ADDED Requirements

### Requirement: Declared request wire encodings
An endpoint def SHALL be able to declare `request.body`
`{ encoding: "json" | "multipart" | "binary", media?: MediaSource[] }`, where a
`MediaSource` is `{ field, path?, filename?, contentType?, maxBytes? }` and
names a body field whose value is a caller-supplied public https URL. ABSENT
`request.body` SHALL mean the pre-change JSON encoding, and a doc carrying none
SHALL be byte-identical to one compiled before this change.

The shape SHALL hold these invariants (compile- and doc-time, both fail closed):
`encoding: "json"` requires `path` on every media source; `multipart` and
`binary` forbid it; `binary` accepts exactly one media source; and every media
source's `field` MUST exist in `input.schema.body`.

#### Scenario: multipart with a file part
- **WHEN** an endpoint declares `request.body: { encoding: "multipart", media: [{ field: "file" }] }`
- **THEN** the compiled doc carries the plan and the doc's `minEngineVersion` floors at `schema.media_since`

#### Scenario: json without a path is refused
- **WHEN** `encoding: "json"` declares a media source with no `path`
- **THEN** compilation fails with DOC_MALFORMED

#### Scenario: no media declaration, no doc change
- **WHEN** a connector declares no `request.body` and no `output.media`
- **THEN** its compiled doc, hash included, is unchanged

### Requirement: Declared embedded-media output paths
An endpoint def SHALL be able to declare `output.media: [{ path, contentType? }]`
— JSON paths whose value is base64 media in the vendor's JSON response. The
`path` SHALL match the restricted JSONPath subset (`PATH_PATTERN`).

#### Scenario: bad path
- **WHEN** `output.media[0].path` is not a restricted JSONPath
- **THEN** compilation fails

### Requirement: Media as a lifecycle capability
`LifecycleUtils` SHALL carry `fetchInput(url, { maxBytes? })` (the URL relay:
`{ contentType, base64, byteLength }`) and `artifacts` (`put(bytes, contentType)
→ url`). Both are EFFECT capabilities: the pure hooks gain neither.

#### Scenario: pure hook has no artifact port
- **WHEN** `output.fromResponse` is invoked
- **THEN** its `utils` carry `json`/`money` only
