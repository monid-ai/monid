# Proposal: add-connector-smitline

## Why

[Smitline](https://smitline.com) is an AI assistant that joins a Zoom,
Microsoft Teams or Google Meet meeting for someone: it listens, speaks when it
is spoken to, asks the questions it was sent with, and reports back. Submitted
by the vendor. The catalog has no tool that attends a meeting: an agent can
place a phone call (`agentic-phone`) but cannot sit in on the video call where
most work is decided.

## What Changes

- **connectors/smitline** - provider (`presets.auth.bearer()` on
  `https://app.smitline.com/v1`) + 1 endpoint, `join-meeting` (Join Meeting).
- **The run is the meeting**, as in `saperly#place-calls`. `start` sends
  Smitline in (`POST /calls`), `poll` reads the call every 10 s, and `stop`
  makes Smitline leave and returns its report. Smitline leaves by itself at
  `maxMinutes`, which the caller must state.
- **Billing.** One pool, US dollars. `PER_UNIT` `SECOND` at $0.0025: $0.15 a
  minute, by the second, while Smitline is in the meeting. Waiting in a lobby
  is free, and so is a meeting it never gets into. The estimate starts at one
  minute, follows the clock every 30 s and never passes `maxMinutes`.
  `consolidate` claims Smitline's own charge. Smitline charges moments after a
  meeting ends, so a finished call whose charge is pending waits up to 24 more
  reads (2 minutes); after that the seconds in the meeting bill.
- **One pooled account, many workspaces.** The key names one Smitline account.
  - No endpoint lists calls, contacts or the profile: a run reads only its own
    call.
  - Each brief carries a `task.id` made from the run id, so two workspaces'
    briefs are never identical: Smitline answers a repeated identical brief with
    the call already under way.
  - `start` first looks for a call with that `task.id` and takes it up, so a
    retried start never joins a meeting twice, even once the first visit is over.
  - The output is an allowlist: how the meeting ended and the report. The
    account's balance, its charge, dashboard links and call ids are not in it.
- **Refusals in three kinds.** What the caller can fix (422, a platform Smitline
  does not join) is relayed. A meeting another run is in is 409
  `call_in_progress` without that run's call id. Everything about the pooled
  account or its seats (key, credit, limits, capacity, a deploy) answers 503
  `provider_unavailable` with the vendor status kept and an ERROR log.
- **connectors/categories.ts** - a new leaf, `meetings`.
- **Synthetic fixtures** - Smitline's own response shapes, placeholder values.

## Capabilities

- `smitline-connector`.

## Non-goals

- Phone calls. Each Smitline account calls from a number of its own, so they
  need a number per workspace: a resource, in a later change.
- `to: "new"` (a meeting room of Smitline's own): the run's output, and so the
  room's link, would reach the caller only after the meeting.
- Live requests from the people in the meeting to the caller's agent
  (`canDo`), and joining by a dial-in number.

## Impact

Connector only: no schema, engine or contract change, no new Unit.
