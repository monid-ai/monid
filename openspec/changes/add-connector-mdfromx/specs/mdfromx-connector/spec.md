# mdfromx connector

## ADDED Requirements

### Requirement: Read a public post without credentials

`mdfromx#posts` SHALL request JSON from `https://mdfromx.com/api/v1/posts`
without authentication or a credit charge.

#### Scenario: A caller provides only a post URL

- **WHEN** the caller supplies a public X or Twitter status link
- **THEN** the request uses `thread=off` and returns the Markdown, post records
  and warnings unchanged.

#### Scenario: A thread request hits the rate limit

- **WHEN** the caller requests a thread and mdfromx responds with 429
- **THEN** the connector preserves the status and problem details without retrying.

### Requirement: Read public data without importing an account history

The connector SHALL expose the seven non-import v1 routes. It SHALL return one
page per request and send a configured bearer key only to search.

#### Scenario: Continue a follower list

- **WHEN** a caller passes the previous page's `nextCursor` as `cursor`
- **THEN** the connector sends that value unchanged to the followers route.

#### Scenario: Search without a key

- **WHEN** the operator has not configured a key
- **THEN** search runs without an Authorization header under the public limits.

#### Scenario: Search with a dedicated key

- **WHEN** the operator sets `MDFROMX_CREDENTIALS_API_KEY` or its alias `MDFROMX_API_KEY`
- **THEN** only search sends the key as a bearer token, never in the URL.
