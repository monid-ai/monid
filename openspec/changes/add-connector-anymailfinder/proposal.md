# Proposal: add-connector-anymailfinder

## Why

[Anymail Finder](https://anymailfinder.com) is a B2B work-email finder and
verifier: every address a find returns is checked live over SMTP before the
response, catch-all domains included, and a find is charged only when it
returns a verified address (https://anymailfinder.com/pricing). Submitted
by the vendor. It adds a second finder to the people-enrichment category
beside `hunterio`, plus two capabilities the catalog lacks: finding the
decision maker in a department at a company when the caller has no name,
and finding the person behind an email address.

The connector matches Monid's hosted Anymail Finder integration, live in
production since 2026-12-21: the same five endpoints, the same rule for
what bills, the same output and the same answer when the vendor refuses
the platform's account.

## What Changes

- **connectors/anymailfinder** - provider (`presets.auth.header("Authorization")`
  on `https://api.anymailfinder.com/v5.1`, the key raw with no scheme,
  90 s request and run timeouts) + 5 synchronous POST endpoints:
  `find-email/person` (Find Person Email), `find-email/decision-maker`
  (Find Decision Maker Email), `find-email/company` (Find Company Emails),
  `verify-email` (Verify Email) and `reverse-email-lookup` (Reverse Email
  Lookup). Display names are the vendor's own.
- **Timeouts.** The three finds and verify set a 180 s request and 190 s
  run timeout and stay synchronous: Anymail Finder asks for 180 s because
  greylisting or a slow mail server holds a few lookups up to 3 minutes,
  and the run is 10 s longer so the request timeout (zero usage) fires
  before the run deadline. Their descriptions say "Most lookups answer in
  seconds; a slow mail server can take up to 3 minutes." Reverse lookup
  keeps the provider's 90 s: the slowest of its 46 calls on Monid's hosted
  connector (2026-12-21 to 2026-12-24) took 17.1 s. The hosted connector
  sets the same values; there a sync call that outlasts the host's wait
  gets its run id to poll.
- **Billing.** One pool, Anymail Finder credits. Every endpoint is leaf
  `PER_UNIT` `RESULT` at its credits when it bills (1, 2, 1, 0.2 and 2) and
  holds one result. A run counts 1 only when the vendor found something
  and its receipt `credits_charged` is not 0: person and decision maker
  `email_status: valid`; company a non-empty `valid_emails`; verify
  `email_status` `valid` or `invalid`; reverse lookup `person_status:
  found`. A miss, `blacklisted`, a verify `risky` verdict, any status not
  listed and a free 30-day repeat (`credits_charged: 0`) count 0. A found
  answer without a usable receipt (missing, not a number, negative) still
  counts 1: a missing receipt is unknown, not free.
- **A billed answer settles its receipt.** `credits_charged` is Anymail
  Finder's receipt to the platform's account. The provider's
  `usage.consolidate` removes it from the output and claims it only on an
  answer that counts 1, as a number above 0 (mrscraper's posture):
  `verify-email` overrides it to claim `valid` and `invalid`, the others
  share the provider's rule. The run then settles what the vendor charged,
  and a receipt off the endpoint's credits (a price change on the
  vendor's side) settles as charged, with the card's count kept as
  `usage.mismatch.derived` and a warning logged. A miss, a `risky`
  answer, a 30-day repeat and a missing receipt claim nothing, so the
  evidence settles: the vendor's docs still charge a `risky` verdict 0.2
  credits, while the hosted integration makes it free to the caller (the
  vendor's price list for resellers); the vendor says its API change
  follows.
- **The account's refusals read neutrally.** A provider `lifecycle.start`
  relays every call and answers a vendor 401 (the platform's key) or 402
  (its credits) as 503 `{error: "provider_unavailable", message: "The
  provider is temporarily unavailable. Please try again later."}`, the
  vendor status kept as `providerHttpStatus`, with an ERROR log; zero
  usage. Passed through, a 401 would read as the caller's own key and a
  402 names the vendor's purchase page (mapsdataai's posture). Every other
  vendor error passes through as data; `output.fromError` digests
  `{error, message}` into `{message, error_code, raw}`.
- **Inputs.** Strict bodies; each find binds the vendor's identification
  rules as a `z.union`: person takes `linkedin_url` alone or a company
  (`domain` or `company_name`) with `full_name` or `first_name` +
  `last_name`; decision maker a company and one to five
  `decision_maker_category` strings; company a company and an optional
  `email_type`; verify and reverse lookup one `email`. The field sets equal
  the vendor's OpenAPI document (2026-12-16) one for one.
- **Per-endpoint synthetic fixtures** - shapes from live v5.1 responses,
  placeholder values (example.com): happy, miss (200 `not_found`), risky
  (person; verify, where the receipt says 0.2 and the run bills nothing),
  invalid verdict (verify), and a 401.
- **openspec/changes/add-connector-anymailfinder** - this proposal; no
  `design.md` (no schema/engine contract change, no new Units).

## Capabilities

- `anymailfinder-connector`.

## Non-goals

- `GET /account` - reports the balance and login email of the key's own
  account; on a platform key that is Monid's account, not useful to a
  caller.
- Bulk search (`/bulk/*`, `reverse-email-lookup/bulk`): every row has a
  single-call endpoint at the same price, so an agent loops the single
  endpoint.
- GeoLead (`/geolead/*`): an async job with no per-row way to tell which
  businesses cost 1 credit and which cost 2, so a run cannot be settled
  exactly.
- `POST /find-email/linkedin-url`: deprecated upstream in favour of
  `find-email/person` with `linkedin_url` alone, same output and price.
- `POST /report/bad-email`: a feedback action whose refund goes to the
  platform's account, not the caller's.
- The `x-webhook-url` header: the vendor would post the result straight to
  a caller's URL, so the run could not read the receipt or settle.
- The removed per-domain purchase endpoints and the vendor's MCP server.
- Host settings, not part of the connector: a per-workspace daily limit
  on `verify-email` (a risky verdict is free to the caller while the
  vendor's docs still charge it), the dollar price of a credit (the broker
  card's job), and the balance probe on `GET /account`. A connector cannot
  declare any of them. A billed answer's receipt is the run's settled
  `usage.credits`, where the host can record it as the platform's cost; a
  receipt on an answer that bills nothing (a risky verdict's 0.2) is not
  in the result.

## Impact

New connector tree plus five lines in `connectors/ids.lock.json`; no
schema/engine/compiler changes - version stays.
