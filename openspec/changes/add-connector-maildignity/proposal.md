# Proposal: add-connector-maildignity

## Why

MailDignity audits outgoing email drafts for pushy, presumptuous, manipulative
or artificial language before they are sent. Adding its check endpoint gives
Monid agents a pre-send quality gate for outreach and other email workflows,
with a clear PASS / REVIEW / FAIL verdict to route on and no new engine
capability.

## What Changes

- Add the `maildignity` provider with Bearer authentication against
  `https://maildignity.com/api/public/v1`, the `decision-models` category, a
  per-call usage model of one MailDignity check, and a provider-level
  `output.fromError`.
- Add `maildignity#check`, a POST to `/check` that audits `email_text` with
  optional `prospect` context in `full` or `fast` mode.
- Add synthetic fixtures (PASS, REVIEW, 401) and one recorded `fast` response.

## Capabilities

- `maildignity-connector`.

## Non-goals

- Sending or rewriting email on the caller's behalf beyond the returned
  `repaired_body`.
- MailDignity's MCP server, browser extensions and account endpoints.

## Impact

New connector tree and one new id in `connectors/ids.lock.json`. No schema or
engine changes.
