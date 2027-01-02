# Proposal: add-connector-lumisreach

## Why

LumisReach (https://www.lumisreach.com) runs AI voice agents on real phone
calls. Its quick-call API takes a phone number and a goal in plain language,
with no number to buy and no assistant to configure, which suits an agent
that needs one call made and one answer back.

## What Changes

- **connectors/lumisreach**: one endpoint, `v1/quick/ai-calls`, in the
  existing `agentic-phone` category. Bearer auth.
- **The run is the call**: start answers 202 with an action id; poll reads
  the action, then the call record for its length and transcript.
- **Guard rails pinned on the wire, not left to the caller**: one US or
  Canadian number per run, "Hi, this is an AI assistant." spoken first, one
  dial with no retries, no voicemail, no audio recording, 10 minutes at
  most. The do-not-call list, opt-outs and calling hours are enforced by
  LumisReach and can't be turned off through this API.
- **Billing**: $0.20 per call placed plus $0.20 per minute by the second,
  in one pool of US dollars. No receipt in any response, so no
  `consolidate`. A call that was never placed is a 409 and free.

## Before this goes live

- **Consent**: the parties agree in writing on who is responsible for the
  called person's consent (TCPA and similar laws) and how misuse is cut off.
- **Resale**: LumisReach's terms don't allow resale without permission, so
  a broker needs that permission in writing.
- **Capacity**: calls without `from_number` leave from a shared number with
  a daily limit. The workspace used here needs its own number or a volume
  agreement first.
- **Fixtures**: only the 401 is recorded. The rest are `synthetic-`, shaped
  from the OpenAPI document. They need replacing with calls to a number the
  tester owns.

## Non-goals

Texts, AI text conversations, campaigns, call and message history, contacts,
numbers, usage and billing: they expose or change the shared workspace.
