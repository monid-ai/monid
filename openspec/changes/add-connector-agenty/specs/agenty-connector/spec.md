# agenty-connector (delta)

## ADDED Requirements

### Requirement: Seven synchronous endpoints on one wire surface
The connector SHALL expose `markdown`, `content`, `links`, `scrape`,
`sitemap`, `redirects` and `emails`, every one a single `POST` against
`https://api.agenty.ai/v1` with Bearer auth and a JSON body, and SHALL NOT
declare a lifecycle. The provider SHALL be named `agenty`.

#### Scenario: Ids derive from the wire path
- **WHEN** the bundle compiles
- **THEN** `POST /markdown` is `agenty#markdown` and `POST /scrape` is
  `agenty#scrape`, with no pinned ids

### Requirement: The published rate card is the settle
`usage.credits` SHALL declare one pool, `default`, in Agenty page credits.
`markdown`, `content` and `links` SHALL bill 5 credits per call;
`sitemap` and `redirects` SHALL bill 1; `emails` SHALL bill 1 per
requested URL. The provider SHALL NOT declare `usage.consolidate`: the
vendor's charge travels in a response header, not the body.

#### Scenario: A rendered page settles at the browser rate
- **WHEN** `markdown` answers 200
- **THEN** `usage` is `{credits: {default: 5}, evidence: {CALL: 1}}` and the
  output is the vendor body unchanged

#### Scenario: Emails bill every requested page
- **WHEN** `emails` is called with two URLs and one of them fails to load
- **THEN** `usage` is `{credits: {default: 2}, evidence: {PAGE: 2}}`

### Requirement: A scrape is charged by how the page is loaded
`scrape` SHALL bill a `page` line of 1 credit on every success plus a
`browser_render` line of 4, counted 1 unless the body has `render: false`
and no truthy `proxy`. Estimate and evidence SHALL apply the same rule to
the validated body. `fields` SHALL be required at the binding.

#### Scenario: A plain fetch costs one credit
- **WHEN** `scrape` is estimated with `render: false`
- **THEN** the estimate is `{credits: {default: 1}, evidence: {page: 1,
  browser_render: 0}}`

#### Scenario: A proxy forces the browser rate
- **WHEN** `scrape` is estimated with `render: false, proxy: "us"`
- **THEN** the estimate is 5 credits with `browser_render: 1`

### Requirement: Provider errors are digested and never billed
`output.fromError` SHALL digest a non-2xx body as `{message, raw}`, with
`message` falling back to `"Agenty API error"` when the body carries none.

#### Scenario: A page the browser could not load
- **WHEN** any endpoint answers 400 `{message: "Status: 403"}`
- **THEN** `isProviderError` is true, `usage` is `{credits: {}, evidence:
  {}}`, and the output is `{message: "Status: 403", raw: {message:
  "Status: 403"}}`

### Requirement: Inputs are gated before the wire
Every body SHALL be strict (unknown keys rejected) and every page URL SHALL
match `^https?://`. `emails.urls` SHALL hold 1 to 10 URLs; `scrape.fields`
1 to 32 fields with a closed `extract` enum; `links.filter` SHALL be one of
`all`, `internal`, `external`; `goToOptions.timeout` SHALL be 100 to 60000.

#### Scenario: A schemeless URL is refused
- **WHEN** any endpoint is called with `url: "scrapingsandbox.com"`
- **THEN** the run fails with `INVALID_INPUT` and nothing is sent
