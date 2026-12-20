# Tasks: add-connector-ticketdesk

## 1. Provider, schemas, category

- [x] 1.1 provider.ts: bearer auth, `https://api.ticketdesk.ai/v1`,
      `default` USD pool, internal-key strip on fromResponse AND fromError
- [x] 1.2 schema/common.ts: digit-string ids (the gate key must be a
      string), state / priority / state-reason enums, shared ticket ref
- [x] 1.3 categories.ts: `customer-support` leaf

## 2. Resource

- [x] 2.1 resources/inbox: free monthly line, verify / release (inbox,
      then agent) / refresh

## 3. Endpoints (10)

- [x] 3.1 provision-inboxes: agent → ai_response automation → inbox saga,
      agent cleanup on failure, seed from the raw inbox body
- [x] 3.2 release-inboxes, list-inboxes
- [x] 3.3 list-tickets: strict query whitelist, per-row inbox re-check,
      empty 404 → empty page
- [x] 3.4 get-tickets, ticket-activities, set-ticket-states: pair check
- [x] 3.5 create-tickets: gated inbox pinned on the wire
- [x] 3.6 send-replies ($0.01 PER_CALL), add-notes (FREE)

## 4. Fixtures + tests

- [x] 4.1 Synthetic chains for every endpoint and the resource ops
- [x] 4.2 Tests: provision happy / alias taken / agent limit; ownership
      404s (foreign inbox, foreign ticket, no upstream call); pooled-row
      drop; strict query keys; reply billing, estimate, rejected send
      free; resource ops
- [ ] 4.3 Replace synthetic chains via `deno task record` once Monid's
      partner account and `TICKETDESK_API_KEY` exist

## 5. Wiring

- [x] 5.1 `deno task ids:check --update`
- [ ] 5.2 Partner account limits confirmed by Ticketdesk (see proposal
      Prerequisites)
