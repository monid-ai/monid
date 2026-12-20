# Add Qufas AI

Qufas offers chat, image and video generation using one bearer credential.
Publish thirteen pinned endpoints, a text generation category and the corresponding
ID lock entries. Reuse the existing transport, lifecycle and USD metering hooks.
The local run loop handles explicit read-only retry signals.

## Design and trade-offs

- One provider owns the bearer credential and USD credit pool. Thirteen logical
  paths separate model-specific limits and rates despite three shared POST
  routes. A strict body schema and a fixed mapping prevent model overrides.
- Chat requests return one final message. When streaming is enabled the hook
  assembles deltas and tool arguments, rejects incomplete streams and uses the
  final token counters. A host can optionally observe chunks locally.
- The run ID doubles as the idempotency key. An unfinished media job stores
  only its external ID. A poll retries the lookup against the original job
  and verifies both the ID and model before accepting delivery.
- Estimates use model rates and requested limits. Settlement prefers the
  provider debit. The Flash 1017/1214 time band alone cannot establish a customer's
  price, so an absent confirmed debit requires reconciliation. Media token
  estimates can understate the cost of visual inputs.
- Run the sealed units offline against trimmed test exchanges. Restore a
  placeholder ID for receipt lookups in the test transport only. No changes
  to the shared recorder or header allowlist are needed.
