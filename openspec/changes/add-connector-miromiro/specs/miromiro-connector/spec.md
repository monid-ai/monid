# miromiro-connector (delta)

## ADDED Requirements

### Requirement: Twelve synchronous endpoints on one wire surface
The connector SHALL expose `code`, `site/pages`, `site/page`, `brand`,
`extract`, `design-md`, `images`, `svg`, `fonts`, `videos`, `audio` and
`lottie`, every one a single GET against `https://miromiro.app/api/v1` with
Bearer auth and scalar query params, and SHALL NOT declare a lifecycle. The
provider SHALL be named `miromiro`.

#### Scenario: Ids derive from the wire path
- **WHEN** the bundle compiles
- **THEN** `GET /code` is `miromiro#code` and `GET /site/pages` is
  `miromiro#site/pages`, with no pinned ids

### Requirement: The vendor's own count settles every JSON success
Every endpoint SHALL meter `PER_UNIT` in `CREDIT` against one pool,
`default`, at 1 pool credit per unit. Its evidence SHALL be
`usage.creditsSpent` from the raw response, read strictly on JSON
endpoints. The estimate SHALL be the published list rate, plus 5 when the
request carries `render: true` (`site/pages` 0, `site/page` 30 flat).

#### Scenario: An uncached call settles the list rate
- **WHEN** `brand` answers 200 with `usage.creditsSpent: 10`
- **THEN** `usage` is `{credits: {default: 10}, evidence: {CREDIT: 10}}`

#### Scenario: A cache hit settles at zero
- **WHEN** `code` answers 200 with `usage.creditsSpent: 0, cached: true`
- **THEN** `usage` is `{credits: {}, evidence: {CREDIT: 0}}`

#### Scenario: A render surcharge settles from the vendor's count
- **WHEN** `images` answers 200 with `usage.creditsSpent: 6`
- **THEN** `usage.credits` is `{default: 6}`

#### Scenario: A JSON success without the count fails loudly
- **WHEN** `fonts` answers 200 with no `usage` object
- **THEN** the run fails instead of settling at zero

### Requirement: Text formats settle at the list rate
`extract` and `design-md` SHALL read `usage.creditsSpent` when the response
is a JSON object carrying it, and otherwise settle the list rate (plus 5
with `render: true`).

#### Scenario: A CSS token file
- **WHEN** `extract` with `format: "css"` answers 200 with a text body
- **THEN** the output is that text and `usage.credits` is `{default: 10}`

### Requirement: The account envelope never reaches the caller
The provider `usage.consolidate` SHALL remove the whole `usage` object from
every JSON success and claim nothing. `output.fromError` SHALL digest an
error as `{message, code?, raw}`; for `invalid_api_key`, `billing_issue`,
`quota_exceeded`, `key_limit_reached` and `site_requires_plan` the message
SHALL be fixed text and `raw` SHALL omit `message` and `statusMessage`.

#### Scenario: The top-up link is stripped from a success
- **WHEN** a success's `usage` carries `remaining`, `warning` and
  `topUpUrl`
- **THEN** the output has no `usage` key and none of those values

#### Scenario: A quota refusal does not relay the plan message
- **WHEN** any endpoint answers 429 with `data.code: "quota_exceeded"` and
  a message containing a top-up link
- **THEN** `usage` is `{credits: {}, evidence: {}}`, `code` is
  `quota_exceeded`, and the output contains no link

#### Scenario: A vendor error keeps its guidance
- **WHEN** `code` answers 404 `not_found` because the selector matched
  nothing
- **THEN** the output's message is the vendor's, which lists the sections
  that exist
