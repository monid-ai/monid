# connector-schema (delta)

## MODIFIED Requirements

### Requirement: Resource definitions are first-class

The resource definition MAY declare `request: {baseUrl}`. When present,
`baseUrl` SHALL be an absolute URL and SHALL override the provider's request
base URL for that resource's lifecycle operations. The request override SHALL
not declare auth, headers, or timeouts; those remain provider-owned.

#### Scenario: Resource uses a separate host

- **WHEN** a resource declares `request.baseUrl` on a host different from its
  provider's base URL
- **THEN** the compiled resource uses that resource-specific URL

#### Scenario: Resource inherits the provider host

- **WHEN** a resource omits `request.baseUrl`
- **THEN** the compiler uses the provider's request base URL
