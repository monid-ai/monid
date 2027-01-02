# Proposal: add-outbound-dev-lookups

## Why

An agent often holds an identifier already: a LinkedIn URL, a list of
website domains, or a person it wants every contact detail for.
outbound.dev answers all three, but through general routes: the searches
take a `linkedinUrl` or a `domains` filter among many fields, and an email
and a phone number for one person take two calls. This change gives each its
own endpoint, with only the input it needs.

## What Changes

Three new ids. Each shares a native route with an existing endpoint, so
each declares its own `endpoint` (contactout's twins) and states the rest of
the request in `input.toRequest`.

- **`outbound-dev#people/profile`** ("Look Up LinkedIn Profile"):
  `POST /people/search` with a required `linkedinUrl` and `limit: 1`.
- **`outbound-dev#companies/enrich`** ("Enrich Companies by Domain"):
  `POST /companies/search` with 1 to 100 `domains` as the filter and a
  `limit` equal to their number, which caps the whole answer: one domain can
  match several companies. `unmatchedDomains` names the domains nothing
  matches, and is absent when `pagination.nextCursor` is present.
- **`outbound-dev#people/enrich/contact`** ("Find Email and Phone"):
  `POST /people/enrich` with `find: "email_and_phone"`. It takes the body of
  the two single lookups and shares their start, so it carries the
  `Idempotency-Key` and claims `X-Charged-Usd`.

**Billing** (`docs.outbound.dev/billing`):

- the profile and company lookups: leaf `PER_UNIT` in `RESULT` at 0.002
  dollars, evidence counting the rows in `data`. A miss is free.
- email and phone: `COMPOSITE` of the four lines the single lookups pin. Only
  what is found is charged.

**Output**: the profile and company lookups drop the same six workspace
fields as the searches (add-connector-outbound-dev design D5), and the
contact lookup drops `personId`.

No schema or engine change, so there is no `design.md`.
