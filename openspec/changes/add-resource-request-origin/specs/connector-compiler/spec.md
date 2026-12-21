# connector-compiler (delta)

## ADDED Requirements

### Requirement: Resource request origins resolve at compile time

The compiler SHALL resolve a resource's base URL as
`resource.request.baseUrl ?? provider.request.baseUrl` and SHALL fail
compilation if neither value exists. The compiled resource document's existing
`request.url` SHALL contain the resolved URL. A resource base URL containing a
query string, a fragment or a path SHALL fail compilation.

#### Scenario: Resource override is compiled

- **WHEN** a resource and its provider declare different base URLs
- **THEN** `ResourceDoc.request.url` contains the resource URL

#### Scenario: No resource or provider base URL

- **WHEN** neither the resource nor provider declares a base URL
- **THEN** compilation fails with a diagnostic identifying the resource

#### Scenario: Query or fragment in the override

- **WHEN** `resource.request.baseUrl` contains a query string or fragment
- **THEN** compilation fails rather than silently dropping it

#### Scenario: Path in the resolved base URL

- **WHEN** the resource or its provider sets a base URL with a path, such as
  `https://api.example.test/v2`
- **THEN** compilation fails rather than dropping the path from every call
