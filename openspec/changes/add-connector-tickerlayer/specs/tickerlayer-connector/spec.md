# tickerlayer-connector (delta)

## ADDED Requirements

### Requirement: TickerLayer provider definition

The tickerlayer provider SHALL declare name `tickerlayer`, `request.baseUrl`
`https://x402.tickerlayer.com`, an EMPTY credential shape with an
`auth.inject` that returns the request unchanged, timeouts 30 s request / 45 s
run, one credit pool `default` ("US dollars") and an `output.fromError`. It
SHALL NOT declare a lifecycle, an `input.toRequest` or a `usage.consolidate`.

#### Scenario: The compiled catalog

- **WHEN** the bundle compiles
- **THEN** exactly 26 `tickerlayer#v1/...` docs exist
- **AND** none of them names an API key

#### Scenario: An unpaid call

- **WHEN** any endpoint answers 402 with `error: "payment_required"`
- **THEN** `isProviderError` is true and usage is
  `{credits: {}, evidence: {}}`
- **AND** the output is `{code: "payment_required", message, raw}`

### Requirement: Flat prices

`quote`, `bond/last`, `markets/status` and `markets/sessions` SHALL bill 0.01
US dollars per successful call; `symbols`, `snapshot` and `markets/holidays`
0.02. A non-2xx answer SHALL bill nothing.

#### Scenario: A quote

- **WHEN** `GET /v1/forex/quote/EURUSD` returns 200
- **THEN** usage is `{credits: {default: 0.01}, evidence: {CALL: 1}}`
- **AND** the output is the vendor's body unchanged

### Requirement: Bars are priced by the requested limit

The six bars endpoints SHALL bill 0.03 US dollars for a `limit` of up to 100,
0.05 up to 500 and 0.10 up to 1000. An absent `limit` SHALL be 500, the
gateway's default. The estimate SHALL equal the bill.

#### Scenario: A page above 100 bars

- **WHEN** bars are requested with `limit: 101`
- **THEN** the estimate and the bill are both 0.05

### Requirement: Inputs the gateway refuses stay off the wire

Path and query schemas SHALL be strict. A stock symbol SHALL carry its country
code (`US:KO`). Dates SHALL be `YYYY-MM-DD`.

#### Scenario: A bare ticker

- **WHEN** `v1/stocks/quote/{symbol}` is called with `KO`
- **THEN** the run fails INVALID_INPUT before any request
