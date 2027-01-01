# attiqolabs-connector (delta)

## ADDED Requirements

### Requirement: AttiqoLabs provider definition and receipt-based INR paise billing

The `attiqolabs` provider SHALL declare `request.baseUrl`
`https://agent-store-vqtm.onrender.com`, auth `presets.auth.bearer()`, credit
pool `default` (`"INR paise"`), and a provider-level `usage.consolidate` that
claims `$.charged_paise` when strictly positive while omitting `output` so the
full gateway receipt reaches the caller intact. Each endpoint SHALL use
`PER_UNIT` (`Unit.RESULT`) paired with shared `attiqoEstimate` and
`attiqoEvidence` hooks that count `1` only when `$.charged_paise > 0`.

#### Scenario: Charged run settles exact paise and preserves full receipt

- **WHEN** an endpoint returns HTTP `200` with `state: "succeeded"` and
  `charged_paise: N`
- **THEN** `result.usage` is `{ credits: { default: N }, evidence: { RESULT: 1 } }`
  and `result.output` deep-equals the gateway response body

#### Scenario: Zero-charged HTTP 200 failure settles at zero

- **WHEN** `attiqolabs#agri-mandi-prices` returns HTTP `200` with
  `state: "failed"`, `charged_paise: 0`, and `released_paise: 25`
- **THEN** `result.usage` is `{ credits: {}, evidence: { RESULT: 0 } }` and no
  positive fallback charge is applied

#### Scenario: Vendor non-2xx error settles at zero

- **WHEN** any endpoint returns HTTP `401`
- **THEN** `isProviderError` is `true` and `result.usage` is
  `{ credits: {}, evidence: {} }`

### Requirement: Run-stable Idempotency-Key forwarding via `lifecycle.start`

Because the gateway rejects requests missing a UUID `Idempotency-Key` header,
each endpoint SHALL execute `POST /v1/run/<toolId>` inside `lifecycle.start`
using `headers: { "Idempotency-Key": data.run.runId }` and body
`{ version: 1, max_price_paise, payload }`, returning `COMPLETED` with the
gateway's HTTP status and body.

#### Scenario: Wire request carries bearer auth, UUID Idempotency-Key, and envelope

- **WHEN** `attiqolabs#identity-validate` runs through the engine
- **THEN** the outbound request hits `/v1/run/in.identity.validate` with
  `Authorization: Bearer ...`, a UUID `Idempotency-Key`, and
  `{ version: 1, max_price_paise: 10, payload }`

### Requirement: Strict input validation and honest scope metadata

All endpoint input schemas SHALL mirror the gateway shapes with optionality
only. `compliance-deadlines` SHALL validate `date` with `z.iso.date()`,
`markets-rates` SHALL declare no body schema (rejecting non-empty bodies), and
every endpoint `meta.description` SHALL state its data scope limits explicitly.
No new leaves are added to `connectors/categories.ts`; endpoints reuse
`government-data`, `company-enrichment`, `news-search`, and `macro`.
