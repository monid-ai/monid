# connector-engine (delta)

## MODIFIED Requirements

### Requirement: Resource lifecycle HTTP calls use the resolved origin

Resource `utils.http` calls with a relative path SHALL resolve against the
origin in the compiled resource document's `request.url`. Provider credentials
SHALL be injected only when a call's target origin matches that resolved
resource origin. Cross-origin calls SHALL remain unauthenticated.

#### Scenario: Authenticated call to the resource origin

- **WHEN** a resource lifecycle function calls `utils.http` with a relative
  path
- **THEN** the request targets the resolved resource origin and carries the
  provider auth descriptor

#### Scenario: Explicit call to another origin

- **WHEN** a resource lifecycle function calls `utils.http` with an absolute
  URL on a different origin
- **THEN** the request is sent without provider auth
