## ADDED Requirements

### Requirement: Read public social data

The connector SHALL expose YouTube channel details, videos, Shorts and community
posts, Instagram profiles by username or ID and recent posts, Facebook profiles,
posts and Reels, and LinkedIn members, companies and company posts.

#### Scenario: Page through public content

- WHEN the caller supplies a supported cursor or page
- THEN the connector returns one page and preserves pagination fields

### Requirement: Apply SignalQub credit receipts

The connector SHALL estimate one credit and hide billing fields from callers.

#### Scenario: Free cache hit

- WHEN a successful response reports zero credits charged
- THEN settlement consumes zero credits and returns no operator balance

#### Scenario: Failed lookup

- WHEN the provider returns a non-success HTTP status
- THEN the operation incurs no usage and returns a neutral error
