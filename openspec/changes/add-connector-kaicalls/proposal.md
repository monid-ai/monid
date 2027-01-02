# Proposal: add-connector-kaicalls

## Why

Some answers are only available by phone: whether a store has an item, what
a repair costs, whether a clinic has an opening. The catalog's calling
providers rent numbers, so an agent buys one before it can place a call.

KaiCalls takes a business's number and a question, places the call from its
own line, and returns what the business said.

## What Changes

- **connectors/kaicalls**: one endpoint, `/call-business`, over
  `POST /api/v1/calls` and `GET /api/v1/calls?id=`, with bearer auth.
- **The run is the call.** It stays RUNNING until the call ends and the
  written answer lands. The idempotency key is the run id, so a repeated
  request never dials twice.
- **Billing**: $0.22 a minute in seconds, from the call's own duration.
  Unanswered and busy calls, calls that never connect, and calls under
  five seconds settle at zero.
- **Pooled account**: list and read routes are left out, output is an
  allowlist, and refusals are worded by the connector.

## Non-goals

- Numbers, answering calls, texting, transcripts and recordings.
- Hang-up: KaiCalls has no public route for it. `max_duration` limits a call.
