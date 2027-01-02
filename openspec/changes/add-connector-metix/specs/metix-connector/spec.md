# metix-connector (delta)

## ADDED Requirements

### Requirement: Metix provider definition
The metix provider SHALL declare name `metix`, `request.baseUrl`
`https://mira-api.metix.ai`, auth `presets.auth.bearer()`, timeouts 60 s
request / 60 s run, and a single credit pool `default` ("Metix API Credits").

#### Scenario: One pool, no lifecycle
- **WHEN** the provider is compiled
- **THEN** every endpoint is a synchronous POST that draws on `default`

### Requirement: Searches and reads settle on the vendor's result count
The provider SHALL declare a `usage.evidence` default that reads the vendor's
own `quota.resultPath`: `$.data.found` as an INTEGER count on the reads, and
the length of the one `$.data.<entity>_ids` array present on the searches. It
SHALL NOT declare a provider-wide `usage.consolidate` or `output.fromResponse`,
because these routes report no meter and their `{code, msg, data}` envelope is
the documented output shape.

#### Scenario: A search counts the IDs it returned
- **WHEN** `POST /v1/people/query` answers 200 with two entries in
  `data.profile_ids`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 2}}` — the
  derived fold, since no claim exists to win over it

#### Scenario: A read counts the integer `found`, not the records
- **WHEN** `POST /entity/v1/profiles/detail-by-id` answers 200 with
  `data.found` of 2 and two entries in `data.results`
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 2}}`, read
  from `found` as a number rather than as a length

#### Scenario: A search or a read is never rewritten
- **WHEN** a search or a read answers 200
- **THEN** the output still carries `code`, `msg` and `data` verbatim, and
  carries no `usage`, `credits` or `charged_credits` field

### Requirement: Account problems are neutral, request problems are not
The provider SHALL declare an `output.fromError` keyed on the vendor's stable
`error_code`. A listed code about the request SHALL be projected to
`{code, message, docs_url}` with the vendor's own text, plus `data.errors` when
the vendor lists several faults. Every other answer
SHALL be projected to the neutral `provider_unavailable`, except
`rate_limited`, which keeps its code and `retry_after_seconds` and SHALL NOT
name the limit reached.

#### Scenario: An exhausted account
- **WHEN** Metix answers 402 `insufficient_quota` with a message stating the
  account's balance and top-up page
- **THEN** the output is the neutral `provider_unavailable`, and neither the
  balance nor the link is in it

#### Scenario: A repairable query
- **WHEN** Metix answers 400 `query_spec`
- **THEN** the output carries that code, Metix's message and its docs page

#### Scenario: An unknown code fails closed
- **WHEN** Metix answers with an `error_code` this connector does not list
- **THEN** the output is the neutral `provider_unavailable`

### Requirement: Structured search is a 25-ID block rate, free on a miss
Each of the six `POST /v1/<entity>/query` endpoints SHALL declare `usage.model`
as `PER_UNIT` over `Unit.RESULT` with `every: 25`, consuming 1 `default` credit
per block on people, jobs and companies and 3 on researchers, papers and
institutions, and `usage.estimate` as the caller-stated `size`. Each SHALL
require `size` at the binding while its mirror keeps the vendor's optionality,
and each mirror SHALL be `.strict()`, matching the vendor's declared
`additionalProperties: false`.

#### Scenario: Blocks round up
- **WHEN** `size` is 26 on `POST /v1/people/query`
- **THEN** the estimate is `{credits: {default: 2}, evidence: {RESULT: 26}}`

#### Scenario: A research block costs three
- **WHEN** `size` is 26 on `POST /v1/papers/query`
- **THEN** the estimate is `{credits: {default: 6}, evidence: {RESULT: 26}}`

#### Scenario: A valid query matching nothing is free
- **WHEN** `POST /v1/people/query` answers 200 with an empty `profile_ids`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: `size` is required and a misspelled key is refused
- **WHEN** the body omits `size`, or carries `sizee`, or sets `size` to 0 or
  10001
- **THEN** the run fails `INVALID_INPUT` before any network call

#### Scenario: The vocabulary is the vendor's to police
- **WHEN** the body carries a `where` tree naming a field this dataset does
  not have
- **THEN** the connector forwards it, and the vendor answers HTTP 400
  `unsupported_query_field` as data with zero usage

### Requirement: Reading records is a 5-record block rate, free on a miss
Each of the six `POST /entity/v1/<entity>/detail-by-id` endpoints SHALL declare
`usage.model` as `PER_UNIT` over `Unit.RESULT` with `every: 5`, consuming 1
`default` credit per block on profiles, jobs and companies and 3 on
researchers, papers and institutions, and `usage.estimate` as the length of the
requested ID array, bounded only by the vendor's own 1 to 100.

#### Scenario: A research block costs three
- **WHEN** six paper IDs are requested
- **THEN** the estimate is `{credits: {default: 6}, evidence: {RESULT: 6}}`

#### Scenario: Not-found records are free
- **WHEN** two IDs are requested and `data.found` is 0
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`, and one empty
  block does not round up to a credit

#### Scenario: A partial hit charges only what resolved
- **WHEN** six job IDs are requested and `data.found` is 5
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 5}}` and the
  missing ID costs nothing

#### Scenario: The estimate prices every requested ID
- **WHEN** seven IDs are requested
- **THEN** the estimate is `{credits: {default: 2}, evidence: {RESULT: 7}}` —
  the honest worst case, since whether an ID resolves is not knowable pre-run

### Requirement: A read refuses a key the vendor would ignore
The read mirrors SHALL be `.strict()`, tighter than the vendor, because these
routes ignore an unknown key and bill the call. They SHALL name `source`, the
vendor's alias for `_source`.

#### Scenario: A misspelled key never reaches the vendor
- **WHEN** the body carries `_sourc` instead of `_source`
- **THEN** the run fails `INVALID_INPUT` before any network call

### Requirement: Natural-language search adds a flat base charged on any 2xx
`POST /v1/people-search` SHALL declare `usage.model` as `COMPOSITE` of
`ai_search_base` (`PER_CALL`, 5 `default` credits) and `profile_ids`
(`PER_UNIT` over `Unit.RESULT`, `every: 25`, 1 credit), and its count hooks
SHALL report only the metered component. Its `meta.notes` SHALL state that the
base is charged on an empty answer, and its `meta.description` SHALL point to
`metix#v1/people/query` for constraints expressible as fields.

#### Scenario: Base plus one block
- **WHEN** the call answers 200 with two profile IDs
- **THEN** usage is
  `{credits: {default: 6}, evidence: {ai_search_base: 1, profile_ids: 2}}`

#### Scenario: The base is drawn on an empty answer
- **WHEN** the call answers 200 with no profile IDs
- **THEN** usage is
  `{credits: {default: 5}, evidence: {ai_search_base: 1, profile_ids: 0}}` —
  the one Metix search that is not free on a miss

#### Scenario: An error draws nothing, base included
- **WHEN** the call answers 401
- **THEN** usage is `{credits: {}, evidence: {}}`, because a flat line is
  drawn once per SUCCESSFUL run

### Requirement: Every search names the read that completes it
Each search endpoint's `meta.description` SHALL name the detail endpoint that
turns its IDs into records and SHALL state the 100-ID cap, and the provider's
`meta.notes` SHALL state that a search returns IDs and no record data. This is
the vendor's own most-common integration failure and `discover` ranks on this
text.

#### Scenario: The two-call shape is discoverable
- **WHEN** an agent inspects `metix#v1/jobs/query`
- **THEN** the description names `metix#entity/v1/jobs/detail-by-id` and the
  100-ID cap, and mentions that `total` can be read for free before paging

### Requirement: Cursors pass through unchanged
A search endpoint SHALL return the vendor's `next` cursor verbatim and accept
it back as `after`, bounded at the vendor's 2048 characters. The connector
SHALL NOT follow the cursor inside a run.

#### Scenario: A caller can page
- **WHEN** a search answers with a `next` string
- **THEN** that exact string is in the output and is accepted as `after` on
  the following call, needing no credential the engine withholds

#### Scenario: A last page is recognizable
- **WHEN** no further page follows
- **THEN** `next` is absent from the output, as Metix sends it

### Requirement: Contact unlock bills the values Metix charged for
`POST /v1/contact/unlock` SHALL declare `usage.model` as `COMPOSITE` of
`personal_email` (8 credits), `work_email` (3) and `phone` (15), each
`PER_UNIT` over `Unit.RESULT`. `usage.estimate` SHALL count every person for
every requested kind. `usage.evidence` SHALL count, per kind, the fields whose
`charged_credits` is above zero, and `usage.consolidate` SHALL claim
`$.data.summary.charged_credits` and remove it from the payload.

#### Scenario: A repeat inside 30 days
- **WHEN** a value comes back `found` with `charged_credits` 0
- **THEN** the value is in the output and usage is `{credits: {}}` with every
  count at 0

#### Scenario: Only found values are billed
- **WHEN** a field comes back `not_found`, `pending` or `disabled`
- **THEN** it adds nothing to the bill

#### Scenario: One caller cannot see another's lookup
- **WHEN** a field carries `charge_note` and `first_unlocked_at`
- **THEN** neither is in the output, nor is any charge, rate or price version

### Requirement: Contact probe bills people answered
`POST /v1/contact/probe` SHALL declare `usage.model` as `PER_UNIT` over
`Unit.RESULT` with `every: 25` consuming 1 credit, count
`$.data.summary.answered`, and claim `$.data.summary.charged_credits`. Its
`meta.notes` SHALL state that `absent` is not proof that a value does not
exist.

#### Scenario: An unanswered person is free
- **WHEN** two people are asked about and `summary.answered` is 1
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`
