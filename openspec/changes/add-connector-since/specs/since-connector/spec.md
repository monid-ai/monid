# since-connector (delta)

## ADDED Requirements

### Requirement: Since.dev provider definition
The since provider SHALL declare name `since`, `request.baseUrl`
`https://api.since.dev/v1`, auth `presets.auth.bearer()`, a provider-level
FREE usage model, and a provider-level `output.fromError` that reads
`message`, then `error`, from the error envelope.

#### Scenario: Catalog surface
- **WHEN** the bundle is compiled
- **THEN** exactly `since#calendar`, `since#since/{model}` and
  `since#packages/{ecosystem}/{name}` exist

### Requirement: Free reads
Every endpoint SHALL settle with no credits and no evidence, on success and
on error, with no `consolidate` fn; both quantities slots SHALL be the one
compiler-synthesized `core#usage.synthesizedEmpty` entry.

#### Scenario: Free settle
- **WHEN** a `since#calendar` run returns 200
- **THEN** usage is `{credits: {}, evidence: {}}` and the output is the
  response body unchanged

#### Scenario: Not listed
- **WHEN** `since#since/{model}` is asked for a model whose cutoff is not
  known and Since.dev answers 404 `not_listed`
- **THEN** the run completes as provider-error data with
  `{credits: {}, evidence: {}}` and the vendor's message

### Requirement: Strict inputs
Each endpoint SHALL reject inputs Since.dev's route schemas reject: an
unknown calendar `kind`, a `within` not written as days (`90d`), an unknown
query key, an empty model id, or a registry outside npm, pypi, crates, go,
maven, nuget, gem and packagist.
