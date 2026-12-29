## ADDED Requirements

### Requirement: Generate one illustration

The connector SHALL request one Illustrious-XL 2.0 image with an inline base64
response and charge per successful image.

#### Scenario: Successful image

- **WHEN** a valid request returns a single base64 image
- **THEN** the connector returns the provider payload and meters one call

#### Scenario: Missing image

- **WHEN** a successful HTTP response lacks the expected image
- **THEN** the connector returns 502 and records no usage

### Requirement: Meter a chat completion

The connector SHALL send text messages to Huihui 27B with streaming disabled
and meter uncached input, cached input and output separately.

#### Scenario: Prefix cache hit

- **WHEN** the provider reports cached tokens within the prompt count
- **THEN** the connector subtracts them from full-price input and bills them at the cached rate

#### Scenario: Inconsistent counters

- **WHEN** cached tokens exceed total prompt tokens
- **THEN** the connector returns 502 and records no usage

#### Scenario: Upstream rate limit

- **WHEN** the provider returns 429
- **THEN** the connector preserves the error and records no usage
