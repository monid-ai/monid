# C2PA Search connector

## ADDED Requirements

### Requirement: Query the indexed public corpus

The connector SHALL send GET requests to `https://c2pa.mutual.solutions/api/assets` with the caller's supported query parameters, without vendor credentials.

#### Scenario: Retrieve a filtered page

- **WHEN** the caller requests a page with optional filters
- **THEN** the response preserves the native JSON page, its provenance fields, methodology version, and pagination cursor, with no vendor usage charge.

#### Scenario: Pass an invalid pagination cursor

- **WHEN** the source rejects the cursor with HTTP 400
- **THEN** the response preserves the source's `invalid_cursor` error, with no vendor usage charge.
