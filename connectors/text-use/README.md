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
- A link lasts until it is released. The person can remove it any time, and it
  ends on its own after 45 days unused; calls then answer `404` and `verify`
  releases the resource.

## Prices

- A linked person (the `whatsapp-link` resource): $4 a month.
- Reads (`chats`, `messages`, `search`, `contacts`): $0.001 per call.
- `updates`: $0.00005 per event delivered; nothing new is free.
- `send`: $0.10 per message. No monthly limit, nothing added to the message.
- Connect, status, link, ack, react, mark-read and disconnect are free.

## Tests

`connector.test.ts` replays chains recorded against a local Text Use test server
with a fake WhatsApp gateway: synthetic people and messages, ids replaced with
example values.
