# connector-testing (delta)

## ADDED Requirements

### Requirement: Resource origin resolution is covered

Resource tests SHALL verify that the resource URL overrides the provider URL,
that omission falls back to the provider URL, and that credential injection
follows the resolved resource origin without leaking to a different origin.

#### Scenario: Resource origin and credential scope

- **WHEN** the compiled resource overrides the provider origin
- **THEN** a relative lifecycle call is authenticated at the resource origin
  and an explicit call to another origin is unauthenticated
