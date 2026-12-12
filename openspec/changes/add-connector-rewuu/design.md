# Design: add-connector-rewuu

Decision record for the Rewuu connector. The contract does not move. The
entries below are the choices the declarative model forced and the places
the connector follows Rewuu's public documentation (read 2026-12-12).

## D1 - Scope: ten endpoints, one host

Ported: identity (`GET /me`), the form reads and the form write, the
event write, current individual links, and the conversation and
withdrawal reads. Not ported:

- **Webhooks** (`GET/POST /webhooks`, `DELETE /webhooks/{id}`). They add
  an account-scope event stream and a secret in the response; that is a
  webhook change with its own security question, not a form read.
- **Bulk links** (`POST /events/bulk`, `GET /events/bulk/{id}`). A batch
  of up to 100 rows and a sending-account handoff is a different job from
  one event's decision, and its results are recovered per batch.
- **OAuth and the MCP connector.** The REST API takes business API keys;
  the MCP surface is the OAuth surface.

One host, one auth scheme, no lifecycle beyond the two POSTs.

## D2 - Billing: BYOK, so FREE

The caller supplies the business's own key and every call draws on that
business's own Rewuu plan and allowances. Monid buys no shared balance and
settles no credits; the vendor's allowances apply to the caller's account
(120 calls a minute per key, 30 form-making tries an hour, the plan's
event checks and response allowance).

The model is therefore `FREE` on every doc (D25/D27): the compiler
synthesizes the one lawful empty quantities fn, and there is no
`consolidate` because there is no Monid-side charge to lift. A future
shared-wallet model would be a MODEL change with a rate card, not a
hidden edit.

The provider notes state the same to the caller: the key stands for one
business, and Monid bills nothing for these calls.

## D3 - Identities: explicit where the native path collides

Eight ids derive from the path. Two must be explicit because two docs
share a wire path:

- `POST /forms` is `rewuu#forms/create`, beside `rewuu#forms` (the GET).
- `GET /forms/options` would otherwise be indistinguishable from
  `GET /forms/{form_id}` at the identity level, so it is
  `rewuu#forms/options`; the path-parameter read is
  `rewuu#forms/{form_id}`.

The ten ids are public API and are committed to `connectors/ids.lock.json`
in the same change.

## D4 - The two POSTs carry a run-stable Idempotency-Key

Rewuu REQUIRES an `Idempotency-Key` on `POST /events` (1 to 128 visible
ASCII characters, no commas or spaces) and accepts one on `POST /forms`
(a UUID), where a retry with the same key and settings returns the form it
already made.

A declarative request cannot carry a caller-supplied header, and a static
header would make every run look like a retry of the first. Both docs
therefore declare ONE shared `lifecycle.start` fn
(`schema/idempotent-start.ts`) that sends the compiled request with
`Idempotency-Key: UUIDv5(DNS namespace, data.run.runId)`. The host's run
identity may be any non-empty string (`order-42`, a string with spaces, or
a minted UUID), so the fn derives an RFC 9562 UUID from it rather than
trusting its shape:

- 36 visible ASCII characters, no commas — valid for `POST /events`;
- exactly the UUID shape `POST /forms` demands;
- deterministic: the same host identity yields the same key on every
  attempt, and different identities yield different keys.

The derivation is SHA-1 over the public DNS namespace and the run id's
UTF-8 bytes, computed inline because a hook fn is a closed term whose
whitelisted globals do not include `crypto`. No private salt is involved.

A host that retries a whole run with a new run id starts a new idempotency
identity; the engine documents that hosts needing retry-stable keys pass
their own. No automatic retry exists in the engine's synchronous path, so
this is a safety property, not a hidden retry loop.

`request` stays the required DATA for both docs; the lifecycle fn sends it
through `utils.request`, so auth is injected at egress for the same
origin exactly as in declarative mode.

## D5 - Inputs mirror the published request bodies

Every object is `.strict()` and mirrors `https://rewuu.com/docs/api` as
read 2026-12-12, with optionality only and no transform:

- **Form create**: `name` (1–60) and `purpose` (1–200) required; language,
  tone, customer disclosure, validity, response limit and rules optional.
  The 16 language ids, three tones and two name formats are the published
  lists; the rule-set ids are UUIDs, as in the read shapes.
- **Event**: `form_id`, `type`, `details` required; `occurred_at`,
  `customer` and `references` optional. `details` is text up to 4,000
  characters or one JSON object up to 8 KB; `references` is up to 20 keys
  of up to 40 characters, declared with `maxProperties`.
- **Lists**: one page per run; `limit` bounds are the vendor's
  (`/forms` 1–100, conversations and withdrawals 1–50), `cursor` is the
  opaque `next_cursor` handed back. A page boundary cannot be promised
  beyond what the vendor returns, so the docs say "one run fetches one
  page".

No field that Rewuu does not publish is invented.

## D6 - Outputs and errors pass through unchanged

Rewuu returns plain JSON objects (no `{data: {...}}` wrapper), so there is
no `output.fromResponse`. A non-2xx is the vendor's one error shape,
`{"error": {"code", "message"}}`, and the engine returns it as provider
data with zero usage; there is no `fromError` digest because the shape is
already the digest. `GET /individual-links` is the one list that is not
paged: it answers `{data: [...]}` with at most three current links.

## D7 - One category leaf

`customer-feedback` ("Collect and read customer feedback: forms,
questions, and the original conversations.") is added to the closed leaf
registry in the same change. No existing leaf names this job; the wording
matches the vendor's own product description without borrowing its
marketing.

## D8 - Fixtures: synthetic only

No Rewuu key is held in this repo, and none may be committed. Every
fixture is hand-written from the public docs, prefixed `synthetic-`, and
carries invented ids, names, links and times. No customer email, phone or
real conversation appears in any fixture.
