# channel3-connector (delta)

## ADDED Requirements

### Requirement: Channel3 provider definition

The channel3 provider SHALL declare name `channel3`, `request.baseUrl`
`https://api.trychannel3.com`, auth `presets.auth.header("x-api-key")`,
timeouts 60 s request / 75 s run, credit pool `default` ("Channel3
credits"), and a provider-level `output.fromResponse`. It SHALL NOT
declare a lifecycle, an `input.toRequest`, a `usage.consolidate`, a
provider-level `usage.estimate` or `usage.evidence`, an
`output.fromError`, or any static request header.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 15 `channel3#...` docs exist, each with a
  `request.url` beginning `https://api.trychannel3.com/v1/`, the same
  `auth.inject` fn key, `timeouts.requestMs` 60000 and `timeouts.runMs`
  75000
- **AND** no doc carries `usage.consolidate`, `input.toRequest`,
  `output.fromError`, a lifecycle, or `request.headers`

#### Scenario: The key travels in one header

- **GIVEN** a resolved `apiKey` credential
- **WHEN** any channel3 endpoint runs
- **THEN** the wire request carries it as `x-api-key`
- **AND** the request carries no `x-user-id` and no `x-conversation-id`
  header

#### Scenario: Vendor non-2xx is zero-billed data

- **WHEN** any endpoint receives a 403, 404, 422, or 429 from the vendor
- **THEN** `isProviderError` is true, usage is
  `{credits: {}, evidence: {}}`, and the output is the vendor's body
  unchanged, with no `disclosure` added

### Requirement: Identities are the vendor's paths and equal v1's

Every endpoint's identity SHALL derive from `request.path`, with no
explicit `endpoint`, and SHALL equal the v1 adaptor's endpoint path for
the same operation.

#### Scenario: The fifteen ids

- **WHEN** the bundle compiles
- **THEN** the channel3 ids are exactly `channel3#v1/search`,
  `channel3#v1/image-search`, `channel3#v1/browse`,
  `channel3#v1/similar`, `channel3#v1/lookup`,
  `channel3#v1/products/{product_id}`, `channel3#v1/brands/search`,
  `channel3#v1/brands`, `channel3#v1/brands/{brand_id}`,
  `channel3#v1/categories/search`, `channel3#v1/categories`,
  `channel3#v1/categories/{slug}`, `channel3#v1/websites/search`,
  `channel3#v1/websites`, and `channel3#v1/websites/{website_id}`

#### Scenario: The fifteen ids are locked

- **WHEN** the compiled bundle is compared with
  `connectors/ids.lock.json`
- **THEN** each of the fifteen ids is present in the lock and none is
  reported new, removed, or renamed

### Requirement: Inputs are strict mirrors of the live OpenAPI

Every input object, nested objects included, SHALL be `.strict()` and
SHALL mirror the vendor's published request schema as read on
2026-11-26, with optionality only: no `.default()` and no transform. The
mirror SHALL include the `pl` language, the `PL` country, the `PLN`
currency, `filters.numeric_attributes`, and `filters.requires_sticker`.
It SHALL NOT include `base64_image`, `config.collection_id`,
`config.offer_refresh_timeout_ms`, or a `country` parameter on any brand
or website endpoint.

#### Scenario: An unknown field is refused before the wire

- **WHEN** `channel3#v1/search` runs with a top-level `querry`, with
  `filters.brand_id`, or with an unknown key inside `filters.price`
- **THEN** each run fails INVALID_INPUT before any wire call

#### Scenario: Base64 image input is refused even beside valid input

- **WHEN** `channel3#v1/search` or `channel3#v1/image-search` runs with
  `base64_image` next to a valid `query` or `image_url`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: Saved collections and the restricted refresh are refused

- **WHEN** any product endpoint runs with `config.collection_id` or
  `config.offer_refresh_timeout_ms`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: Search modes belong to search alone

- **WHEN** `channel3#v1/image-search`, `channel3#v1/browse`, or
  `channel3#v1/similar` runs with `config.mode`
- **THEN** the run fails INVALID_INPUT
- **AND** `channel3#v1/search` accepts `config.mode` of `default`,
  `keyword`, or `agentic`

#### Scenario: Vendor defaults are not injected

- **WHEN** `channel3#v1/lookup` runs with only `url`
- **THEN** the wire body is exactly `{url}`, with no `realtime_fetch`
  and no `max_staleness_hours`

#### Scenario: The Polish locale is accepted

- **WHEN** `channel3#v1/search` runs with
  `config: {language: "pl", country: "PL", currency: "PLN"}`, or
  `channel3#v1/products/{product_id}` runs with the same three as query
  parameters
- **THEN** the input validates and the three values reach the wire

#### Scenario: The filters added upstream are forwarded

- **WHEN** `channel3#v1/search` runs with
  `filters: {requires_sticker: true, numeric_attributes: {<handle>:
  {min: 13, max: 16, unit: "in"}}}`
- **THEN** the input validates and both filters reach the wire unchanged
- **AND** a range object carrying any key other than `min`, `max`, or
  `unit` fails INVALID_INPUT

### Requirement: One-of rules are enforced before the wire

`channel3#v1/search` SHALL accept a body only when at least one of
`query`, `image_url`, or `page_token` is present with a non-null value.
`channel3#v1/browse` SHALL accept a body only when at least one of
`filters.brand_ids`, `filters.category_ids`, or `filters.website_ids` is
a non-empty array. Both rules SHALL compile as `anyOf` arms, never as a
refinement. `channel3#v1/image-search` SHALL require `image_url` on
every request, and `channel3#v1/similar` SHALL require `product_id`.

#### Scenario: A search with nothing to search by

- **WHEN** `channel3#v1/search` runs with `{}`, with `{limit: 5}`, or
  with `{query: null}`
- **THEN** each run fails INVALID_INPUT before any wire call
- **AND** `{query: "running shoes"}`,
  `{image_url: "https://cdn.example.com/shoe.jpg"}`, and
  `{page_token: "abc"}` are each accepted

#### Scenario: A browse with no scope

- **WHEN** `channel3#v1/browse` runs with `{filters: {}}`, with
  `{filters: {brand_ids: []}}`, or with `{filters: {gender: "male"}}`
- **THEN** each run fails INVALID_INPUT before any wire call
- **AND** `{filters: {category_ids: ["sneakers"]}}` is accepted

#### Scenario: An image search page without its image

- **WHEN** `channel3#v1/image-search` runs with only `page_token`
- **THEN** the run fails INVALID_INPUT, because the vendor needs the
  original `image_url` on every page
- **AND** a body carrying a text `query` fails INVALID_INPUT

### Requirement: URL and path-identifier inputs are gated by pattern

`image_url` SHALL match only an `http://` or `https://` URL whose host
is a domain name. The lookup `url` SHALL match only an `http://` or
`https://` URL. Every path identifier (`product_id`, `brand_id`, `slug`,
`website_id`) SHALL be non-empty, contain no whitespace, and be neither
`.` nor `..`. Each rule SHALL compile as a `pattern`.

#### Scenario: Only a public http(s) image URL passes

- **WHEN** `image_url` is a `data:` URL, raw base64 text, a `file:` URL,
  `http://127.0.0.1/a.png`, or `http://localhost/a.png`
- **THEN** the run fails INVALID_INPUT before any wire call
- **AND** `https://cdn.example.com/a.png` is accepted

#### Scenario: A lookup takes a web page address

- **WHEN** `channel3#v1/lookup` runs with `url` of `ftp://example.com/p`
  or of `not a url`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: A dot segment cannot redirect the path

- **WHEN** `channel3#v1/categories/{slug}` runs with `slug` of `.`, of
  `..`, or of a value containing a space
- **THEN** the run fails INVALID_INPUT before any wire call
- **AND** `channel3#v1/websites/{website_id}` accepts `nike.com`

### Requirement: Numeric and length bounds are the vendor's

`limit` SHALL be bounded 1-30 on the four product-page endpoints, 1-20
on the three vocabulary searches, and 1-100 on the brand and website
lists. `page_size` SHALL be bounded 1-100 and `page` SHALL be at least
1 on the category list. A vocabulary `query` SHALL be 1-200 characters,
and `max_staleness_hours` SHALL be at least 1.

#### Scenario: The page size bound sits one past the limit

- **WHEN** `channel3#v1/search` runs with `limit: 31`
- **THEN** the run fails INVALID_INPUT, and `limit: 30` is accepted

#### Scenario: A vocabulary search is capped at twenty

- **WHEN** `channel3#v1/brands/search` runs with `limit: 21`, or with a
  `query` of 201 characters
- **THEN** the run fails INVALID_INPUT before any wire call

### Requirement: No unvalidated query parameter reaches the vendor

The five POST endpoints, `channel3#v1/brands/{brand_id}`,
`channel3#v1/categories/{slug}`, and `channel3#v1/websites/{website_id}`
SHALL each declare an empty strict `queryParams` schema, so that every
query parameter on every channel3 wire request has passed a schema.

#### Scenario: A stray query parameter on a body endpoint

- **WHEN** `channel3#v1/search` runs with a valid body and
  `queryParams: {debug: "1"}`
- **THEN** the run fails INVALID_INPUT before any wire call

#### Scenario: The commission-scoping parameter is refused everywhere

- **WHEN** any of the six brand or website endpoints runs with
  `queryParams.country`
- **THEN** the run fails INVALID_INPUT before any wire call

### Requirement: Path and array parameters reach the wire as the vendor spells them

Path identifiers SHALL be percent-encoded into the URL by the engine,
and the array query parameters `website_ids` and `category_ids` SHALL
travel as repeated keys in the caller's order. No endpoint SHALL declare
`input.toRequest`: the validated input is the wire request.

#### Scenario: Two retailers on one product

- **WHEN** `channel3#v1/products/{product_id}` runs with
  `website_ids: ["nike.com", "footlocker.com"]`
- **THEN** the request URL carries
  `website_ids=nike.com&website_ids=footlocker.com`

#### Scenario: A retailer looked up by its domain

- **WHEN** `channel3#v1/websites/{website_id}` runs with
  `website_id: "nike.com"`
- **THEN** the request URL is
  `https://api.trychannel3.com/v1/websites/nike.com`

#### Scenario: An identifier with a reserved character

- **WHEN** `channel3#v1/products/{product_id}` runs with
  `product_id: "a/b"`
- **THEN** the request URL path ends `/v1/products/a%2Fb`

#### Scenario: Typed scalars become query text

- **WHEN** `channel3#v1/categories` runs with
  `{roots_only: true, page: 2, page_size: 50}`
- **THEN** the request URL carries `roots_only=true`, `page=2`, and
  `page_size=50`

### Requirement: Ten reads are free

`channel3#v1/products/{product_id}` and the nine brand, category, and
website endpoints SHALL declare the `FREE` model.

#### Scenario: A free read settles at nothing

- **WHEN** any of the ten returns a 2xx
- **THEN** usage is `{credits: {}, evidence: {}}`
- **AND** its estimate is `{credits: {}, evidence: {}}`

### Requirement: A lookup draws one credit per successful call

`channel3#v1/lookup` SHALL declare a flat `PER_CALL` model consuming 1
from the `default` pool.

#### Scenario: A resolved URL

- **WHEN** `channel3#v1/lookup` returns a 2xx carrying `product`
- **THEN** usage is `{credits: {default: 1}, evidence: {CALL: 1}}`

#### Scenario: A URL the catalog cannot resolve

- **WHEN** `channel3#v1/lookup` receives a 404
- **THEN** usage is `{credits: {}, evidence: {}}`

### Requirement: A product page draws one credit and an empty page draws none

`channel3#v1/search`, `channel3#v1/image-search`, `channel3#v1/browse`,
and `channel3#v1/similar` SHALL each declare a `PER_UNIT` model on
`Unit.RESULT` consuming 1 from the `default` pool, with an estimate of
one result and an evidence that counts 1 when the raw 2xx body carries a
non-empty `products` array and 0 otherwise. Both fns SHALL be authored
on the endpoint. The count SHALL NOT scale with the number of products.

#### Scenario: A page with products

- **WHEN** any of the four returns a 2xx whose `products` holds one
  product, or thirty
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`
  with no `mismatch`

#### Scenario: An empty page is free to the caller

- **WHEN** any of the four returns a 2xx with `products: []`
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A body without a product list

- **WHEN** any of the four returns a 2xx whose body has no `products`
  array
- **THEN** usage is `{credits: {}, evidence: {RESULT: 0}}` and the run
  does not fail

#### Scenario: A later page is another call

- **WHEN** `channel3#v1/search` runs with only the `page_token` of an
  earlier page and the page holds products
- **THEN** usage is `{credits: {default: 1}, evidence: {RESULT: 1}}`

#### Scenario: The estimate promises one page

- **WHEN** any of the four is estimated with any valid input
- **THEN** the promise is `{credits: {default: 1}, evidence: {RESULT: 1}}`,
  and an empty page settles below it, never above

### Requirement: Commission-rate fields are removed from every output

Every channel3 endpoint SHALL remove the keys `max_commission_rate` and
`best_commission_rate` from its 2xx output at any depth and SHALL leave
every other field as the vendor sent it, including fields the mirror
does not describe.

#### Scenario: An offer nested in a search result

- **WHEN** `channel3#v1/search` returns products whose `offers[]` carry
  `max_commission_rate`
- **THEN** no object in the output has that key
- **AND** every other key of every offer is unchanged

#### Scenario: A brand or website record

- **WHEN** `channel3#v1/brands/search`, `channel3#v1/brands/{brand_id}`,
  `channel3#v1/websites`, or `channel3#v1/websites/{website_id}` returns
  records carrying `best_commission_rate`
- **THEN** no object in the output has that key

#### Scenario: A field the mirror has never seen

- **WHEN** a product arrives with `sticker_url` or with a key that is in
  no published schema
- **THEN** the key is present in the output unchanged

### Requirement: The disclosure travels with the buy links

The six endpoints whose output carries buy links SHALL add a top-level
`disclosure` whose value is exactly `We may earn a commission when you
buy through links on this page.` to every 2xx output that is a JSON
object, in an endpoint-level `output.fromResponse` that also removes the
commission-rate fields. The nine brand, category, and website endpoints
SHALL NOT add it. No `meta` text SHALL contain "commission" or
"affiliate".

#### Scenario: The six link-returning endpoints

- **WHEN** the compiled bundle is inspected
- **THEN** exactly `channel3#v1/search`, `channel3#v1/image-search`,
  `channel3#v1/lookup`, `channel3#v1/products/{product_id}`,
  `channel3#v1/browse`, and `channel3#v1/similar` declare their own
  `output.fromResponse`

#### Scenario: A search page carries the notice and no rate

- **WHEN** `channel3#v1/search` returns a page of products
- **THEN** `output.disclosure` is the notice verbatim
- **AND** no object in the output has `max_commission_rate`

#### Scenario: The free product detail carries it too

- **WHEN** `channel3#v1/products/{product_id}` returns a product
- **THEN** `output.disclosure` is the notice verbatim, because the
  obligation follows the links and not the price

#### Scenario: An empty page still carries it

- **WHEN** `channel3#v1/browse` returns a 2xx with `products: []`
- **THEN** `output.disclosure` is present and usage is
  `{credits: {}, evidence: {RESULT: 0}}`

#### Scenario: A vocabulary read carries none

- **WHEN** any brand, category, or website endpoint returns a 2xx
- **THEN** the output has no `disclosure` key

#### Scenario: One function serves the six

- **WHEN** the compiled bundle is inspected
- **THEN** the six link-returning docs reference one
  `output.fromResponse` fn key, the nine other docs reference the
  provider's, and the two keys differ

#### Scenario: Catalog copy stays free of the notice

- **WHEN** every `summary`, `description`, and `notes` entry of the
  provider and the fifteen docs is read
- **THEN** none contains "commission" or "affiliate"

### Requirement: Catalog copy points at the live documentation

Every doc SHALL carry a `docsUrl` beginning `https://channel3.ai/docs/`
that resolves without a redirect, and no doc SHALL declare
`meta.categories`. Guidance v1 delivered as run hints SHALL appear in
the endpoint's `description` or `notes`.

#### Scenario: No doc links the retired documentation host

- **WHEN** the fifteen compiled docs are inspected
- **THEN** no `docsUrl` contains `docs.trychannel3.com`

#### Scenario: A search doc says where filter values come from

- **WHEN** `channel3#v1/search` is inspected
- **THEN** its description or notes name the brand, category, and
  website search endpoints as the source of `filters.brand_ids`,
  `filters.category_ids`, and `filters.website_ids`

### Requirement: Shared notes sit where they are true

The provider `meta.notes` SHALL state that a vendor 429 is zero-billed
data to retry after five seconds. The notes of the six link-returning
endpoints SHALL state that the output's `disclosure` belongs next to the
buy links, that a run's output is a snapshot of offers, and that offer
prices are not what the call costs. Each paged endpoint's notes SHALL
name its own continuation field.

#### Scenario: The offer notes ride the link endpoints only

- **WHEN** the fifteen compiled docs are inspected
- **THEN** every doc carries the provider's 429 note
- **AND** the disclosure, snapshot, and retail-price notes appear on
  exactly the six link-returning endpoints

#### Scenario: Paging is stated per endpoint

- **WHEN** a paged doc is inspected
- **THEN** its notes name its own continuation field: `page_token` from
  `next_page_token` on the four product-page endpoints, `cursor` from
  `next_cursor` on the brand and website lists, and `page` with
  `page_size` on the category list
