# connector-compiler (delta)

## ADDED Requirements

### Requirement: Media fields are emitted only when declared
The compiler SHALL emit `request.body` and `output.media` into the doc ONLY when
the def declares them (`pruneUndefined`), and SHALL NOT emit any other new key.
A doc declaring no media SHALL keep its exact bytes and hash.

#### Scenario: Declared plan is emitted
- **WHEN** an endpoint declares a multipart `request.body` plan
- **THEN** the doc's `request.body` carries the same plan

### Requirement: Media floors only media docs
`minEngineVersion` SHALL include `schema.media_since` iff the doc carries
`request.body` or `output.media`. `doc_format_since`, `fn_abi_since` and
`async_since` SHALL NOT move (design D56).

#### Scenario: A media doc floors at media_since
- **WHEN** the only fn a doc references is a `fn_abi_since`-era preset
- **THEN** its `minEngineVersion` is `schema.media_since`

#### Scenario: A non-media doc keeps its floor
- **WHEN** a doc declares no media
- **THEN** its `minEngineVersion` is exactly what it was before this change

### Requirement: Plan invariants are compile errors
The compiler SHALL reject a `request.body` plan that breaks the D49 invariants
(json without `path`; multipart/binary with `path`; binary with != 1 source; a
`field` absent from `input.schema.body`) and an `output.media` path outside
`PATH_PATTERN`.

#### Scenario: Unknown media field
- **WHEN** `request.body.media[0].field` is not a property of `input.schema.body`
- **THEN** compilation fails with DOC_MALFORMED
