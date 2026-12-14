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
