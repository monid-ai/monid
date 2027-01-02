# Design: add-connector-lobstr

## D1: One provider, ids from the operation, one wire path

Every endpoint posts to `/run`; the public identity is declared
(`endpoint: "/google-maps/places/search"`), because the wire path is
transport plumbing (the apify posture). A lobstr.io source spells with an
underscore (`google_maps`), which an id segment cannot carry, so it is
kebab-cased in the id and the folder; `toRequest` sends the native name.
Folders are flat (`endpoints/google-maps-places-search/`): leaf folder
names are unique across the connector.

## D2: Generated from the public catalog

`deno task lobstr:scaffold` reads `GET /v2/catalog` and each contract (no
key), then writes `endpoint.ts` and `schema/inputs.ts` per operation and
`test-inputs.json` (each contract's first example). Descriptions are the
catalog's `summary` and `use_when`, written for agents; a reference to
another operation (`google_maps/places/get`) is rewritten to its Monid id
(`lobstr#google-maps/places/get`). The JSON Schema keywords the catalog
uses (type, enum, bounds, pattern, required, `additionalProperties:
false`) map to zod one to one, so options are as strict as the contract.
Defaults and examples go into `.describe()`, never `.default()`: lobstr.io
applies its own defaults, and a filled default can collide with an option
that is valid only with another.

## D3: Credits pool, the meter as the claim, a page only when it holds records

One pool, `default`, in lobstr.io credits; the $/credit of the account's
plan is the broker card's job. Each endpoint's card is PER_UNIT·PAGE at the
catalog's `price.credits_per_call`. The provider `evidence` counts a page
when the answer's `count` is above 0: an empty page is free on lobstr.io's
side (every operation's `price.free` lists `empty` where a page can be
empty), and a failed call is a non-2xx error, zero by the engine. The
provider `consolidate` claims `cost.credits` and plucks `cost` and
`balance` out of the output in the same motion; a present 0 prunes and the
fold, which counted no page, settles at zero.

## D4: Operations that need an account stay out; optional accounts run signed out

A contract whose `requires.account` has no `when` needs a session the
caller connects to lobstr.io (POST /v2/accounts): skipped. Where the
account is optional (`requires.when`: Facebook Marketplace listings,
Pinterest search, X profiles), the endpoint runs signed out: the `account`
option is dropped, and the sentences that describe the account are rewritten by
exact substring (the script fails when the catalog text moves).

## D5: Fixtures and errors

The answer shape is the same for every operation, so shared chains test
every endpoint (fixture strategy v2): `page`, `empty-page`, `one-record`,
`provider-error`, recorded on 2026-12-08 through the lobstr.io MCP server,
which serves `/v2/run` in process; the `balance` values are placeholders.
`insufficient-credits` is a real 402, recorded on 2026-12-08 against
/v2/run with a test account short of credits. `output.fromError`
digests `{error: {code, message, param, retryable}}` as `{message, code,
param?, retryable, raw}`; the account-level codes (insufficient_credits,
invalid_api_key, concurrency_limit, balance_unavailable) speak of the
account's credits, key or plan, so their message is replaced and `raw`
withheld.

## D6: Timeouts

`requestMs` and `runMs` are the contract's `deadline.max_s` plus 10 s, so a
caller's `timeout_s` up to the maximum is honoured.
