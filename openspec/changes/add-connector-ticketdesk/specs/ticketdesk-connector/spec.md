# ticketdesk-connector (delta)

## ADDED Requirements

### Requirement: Ticketdesk provider definition
The ticketdesk provider SHALL declare name `ticketdesk`, `request.baseUrl`
`https://api.ticketdesk.ai/v1`, auth `presets.auth.bearer()`, one credit
pool `default` ("US dollars"), category `customer-support`, and ONE output
projection, used as both `fromResponse` and `fromError`, that removes
`account_id`, `api_key`, and `idempotency_key` at any depth.

#### Scenario: The shared account never leaks
- **WHEN** any endpoint returns a body carrying `account_id`
- **THEN** the output does not contain `account_id`

### Requirement: Inboxes are owned resources
The connector SHALL define resource `ticketdesk/inbox` with data `{email,
name, externalRefs?: {agent}}`, usage `resourceUsage.free()`, and
lifecycle verify / release / refresh against `/v1/inboxes/{id}`. Release
SHALL delete the inbox and then its agent, treating 404 as success, and
SHALL throw on any other failure.

#### Scenario: Provisioning seeds the inbox
- **WHEN** `/provision-inboxes` creates the agent, its `ai_response`
  automation, and the inbox (inbox_id 7, agent_id 11)
- **THEN** the run seeds `ticketdesk/inbox` with externalId `"7"`,
  identifier the inbox address, and `externalRefs.agent` `"11"`
- **AND** usage is `{credits: {}}`

#### Scenario: A failed inbox create cleans up
- **WHEN** the inbox create fails after the agent was created
- **THEN** the agent is deleted, the vendor error is the output, and
  nothing is seeded

#### Scenario: An inbox create that throws
- **WHEN** the inbox create throws (the outcome is unknown)
- **THEN** the newest inboxes are read; an inbox naming the new agent
  completes the run as created and seeded
- **AND** otherwise the agent is deleted and the original error rethrown

#### Scenario: AI replies cannot be enabled
- **WHEN** the inbox exists but the `ai_response` automation fails
- **THEN** the inbox is still seeded, with `ai_replies: false`

#### Scenario: Release deletes before it releases
- **WHEN** `/release-inboxes` is called for an owned inbox
- **THEN** the run deletes the inbox and then its agent, and only when
  both succeed (or are already gone) does it emit the RELEASES mark
- **AND** when either delete fails, the run completes as that error with
  no mark, so the ownership row stays

### Requirement: Ticket calls are scoped to an owned inbox
Every ticket endpoint SHALL bind `uses` on its `inbox_id`. Endpoints
addressing one ticket SHALL fetch it first and continue only when
`$.inbox.inbox_id` equals the gated inbox; otherwise they SHALL complete
as 404 `ticket_not_found` without any further upstream call. The ticket
list SHALL accept only `inbox_id`, `state`, `priority`, `search`,
`offset`, and `limit`, and SHALL drop rows whose `inbox_id` differs.

#### Scenario: A foreign inbox
- **WHEN** any ticket endpoint is called with an inbox the workspace does
  not own
- **THEN** the run completes 404 with zero usage and no upstream call

#### Scenario: Foreign and missing tickets are indistinguishable
- **WHEN** a ticket endpoint names a ticket of another inbox, or one that
  does not exist
- **THEN** both complete 404 `ticket_not_found` with the same body and
  no `providerHttpStatus`

#### Scenario: A foreign ticket under an owned inbox
- **WHEN** `/send-replies` names owned inbox 7 and ticket 43 of inbox 8
- **THEN** the run completes 404 `ticket_not_found`, no reply is sent,
  and usage is `{credits: {}}`

#### Scenario: Query keys that would widen the filter
- **WHEN** `/list-tickets` receives `joinOperator` or `filters`
- **THEN** the input is rejected as INVALID_INPUT before any upstream
  call

#### Scenario: Whitespace-only text
- **WHEN** a text field (reply or note content, subject, name) is only
  whitespace
- **THEN** the input is rejected as INVALID_INPUT (the compiled JSON
  Schema cannot trim, so each such field carries a `\S` pattern)

### Requirement: Replies are the only billed call
`/send-replies` SHALL be PER_CALL 0.01 in pool `default`; every other
endpoint SHALL be FREE. A non-2xx reply SHALL bill zero.

#### Scenario: A sent reply
- **WHEN** `POST /v1/activities` with `type: "reply"` returns 200
- **THEN** usage is `{credits: {default: 0.01}}`
