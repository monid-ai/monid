# Proposal: add-connector-ticketdesk

## Why

Ticketdesk AI (ticketdesk.ai) is an AI help desk: email inboxes for AI
agents, ticketing, and AI replies, behind one bearer-key REST API
(`https://api.ticketdesk.ai/v1`). Agents on Monid have no customer-support
surface today. This adds one: an agent can get a support address, read
the tickets that arrive there, reply to customers, and close tickets.

Everything in Ticketdesk is per-account state, and Monid calls it with one
pooled credential. vaquill and channel3 left their per-key state surfaces
out for exactly this reason. Here the resource model solves it the way
saperly does for phone numbers: an **inbox** is an owned resource, and
every ticket call is scoped to an inbox the workspace owns.

## What Changes

- **connectors/ticketdesk**: bearer auth, one `default` pool (US
  dollars), provider-wide strip of `account_id` / `api_key` /
  `idempotency_key` on success and error bodies.
- **Resource `ticketdesk/inbox`**: `<alias>@e.ticketdesk.ai` plus its own
  AI agent (internal pointer `externalRefs.agent`). Free to hold
  (`resourceUsage.free()`). `verify` = `GET /v1/inboxes/{id}` (404 ⇒
  inactive), `release` = delete the inbox, then its agent (404 tolerated),
  `refresh` re-reads name, address, and agent pointer.
- **10 endpoints**:
  - `ticketdesk#provision-inboxes`: saga `POST /v1/agents` →
    `PUT /v1/automations/{agent_id}` (`ai_response`, first reply) →
    `POST /v1/inboxes`. A failure after the agent exists deletes it. FREE.
  - `ticketdesk#release-inboxes`: local ack + RELEASES mark. FREE.
  - `ticketdesk#list-inboxes`: served from `utils.resources.owned`. FREE.
  - `ticketdesk#list-tickets`: `GET /v1/tickets?inbox_id=`, strict query
    whitelist, rows re-filtered to the inbox, upstream's empty-404 becomes
    an empty page. FREE.
  - `ticketdesk#get-tickets`, `ticketdesk#ticket-activities`,
    `ticketdesk#set-ticket-states`: gated inbox + pair check on the
    ticket's `inbox.inbox_id`. FREE.
  - `ticketdesk#create-tickets`: declarative, wire `inbox_id` pinned to
    the gated one, `source: "api"`. FREE.
  - `ticketdesk#send-replies`: emails the customer. **PER_CALL $0.01.**
  - `ticketdesk#add-notes`: internal note. FREE.
- **New category leaf `customer-support`** in `connectors/categories.ts`.
- Fixtures: all `synthetic-`, shaped from the Ticketdesk API source
  (controllers and services), no recordings yet.

## Tenancy, enforced structurally

- Upstream lists return the whole shared account. No endpoint relays one
  unfiltered: inboxes come from the ownership window, tickets are
  filtered by an owned inbox and re-checked per row.
- `GET /v1/tickets` turns unknown query keys into column filters joined
  by a caller-settable `joinOperator`, so `joinOperator=or` would OR the
  inbox filter away. The query schema is strict; only `inbox_id`,
  `state`, `priority`, `search`, `offset`, `limit` reach the wire.
- Ticket-scoped calls fetch the ticket first and require
  `inbox.inbox_id` to equal the gated inbox. Foreign, unknown, and
  mismatched ids are the same 404, and a reply to a foreign ticket is
  never sent (and never billed).
- `assignee`/`user_id`, attachments, agents, automations, canned
  responses, and team members are not exposed: they name objects on the
  shared account.

## Prerequisites (vendor side)

- Monid's Ticketdesk account needs inbox and AI-agent limits above the
  public plans (Enterprise caps at 35 inboxes / 40 agents). Ticketdesk
  provides this as a partner account. Until then, provisioning past the
  cap fails cleanly as the vendor's 402, as data.

## Non-goals

- Website chatbots (`/chatbots`): an embed snippet per site is a second
  resource kind, for a follow-up change.
- Webhooks for new tickets: Ticketdesk webhooks are account-wide; a
  per-inbox routing hook can follow once deliveries name the inbox.
- Training sources for the inbox's agent.

## Impact

New connector tree and one new category leaf. No schema or engine
contract change: `ENGINE_VERSION` unchanged, no new hook, no new preset.
