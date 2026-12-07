# Text Use

[Text Use](https://text-use.com) gives an agent access to the WhatsApp of the
person it works for: read their chats, search messages, find contacts, follow
new messages and, if they allow it, reply as them.

## How an agent uses it

1. `text-use#connect` returns a `connect_url`. The agent shows it to the person,
   who opens it, scans the QR code with WhatsApp (no separate sign-up), sees the
   agent's name and that it comes through Monid, and approves **read only** or
   **read and reply**.
2. `text-use#connect-status` (poll every few seconds) answers
   `409
   authorization_pending` until then, and afterwards returns a
   `link_id`. The link becomes a `text-use/whatsapp-link` resource of the
   workspace.
3. Every other endpoint takes that `link_id`: `chats`, `messages`, `search`,
   `contacts`, `updates` + `ack`, `send`, `react`, `mark-read`, `link`.
4. `text-use#disconnect` gives the access back.

## Access rules

- A `link_id` is bound to the workspace that connected it (resource ownership
  gate) and, on Text Use's side, to the Monid partner key: it is not a Text Use
  API key and does nothing on its own.
- The person's choices apply to every call: read only links can't send, hidden
  chats never appear, new chats only if they allow them, Text Use's plan limits
  apply.
- A link lasts at most 30 days. The person can remove it any time from their
  dashboard; calls then answer `404` and `verify` releases the resource.

## Prices

Connect, status, link, ack and disconnect are free. Reads are $0.001 per call,
`react` and `mark-read` $0.001, `send` $0.005.

## Tests

`connector.test.ts` replays chains recorded against a local Text Use test server
with a fake WhatsApp gateway: synthetic people and messages, ids replaced with
example values.
