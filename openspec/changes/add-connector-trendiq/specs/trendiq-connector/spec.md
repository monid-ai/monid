# trendiq-connector (delta)

## ADDED Requirements

### Requirement: Trend IQ provider definition
The provider SHALL declare name `trendiq`, Bearer authentication,
`https://trendiq.net` as its base URL, request and run timeouts of 95 seconds,
and one credit pool named `default` in US dollars. The usage model SHALL be
PER_CALL at 0.5 dollars.

#### Scenario: A plan is billed once
- **WHEN** Trend IQ answers 200 with a trade plan
- **THEN** usage settles as `{credits: {default: 0.5}, evidence: {CALL: 1}}`

#### Scenario: No plan is not billed
- **WHEN** Trend IQ answers 401, 404, 422, 429 or 5xx
- **THEN** the run completes as a provider error with zero usage

### Requirement: Trade plan endpoint
The connector SHALL provide `/v1/analyze` as a POST to
`/api/v1/partner/analyze`. Input SHALL require `symbol`, Hyperliquid's market
name (an optional dex prefix of 1 to 8 alphanumerics starting with a letter
and a colon, then 1 to 20 alphanumerics), and `timeRange` as `15m`, `1h`,
`4h` or `1d`; it SHALL accept optional `tradeType` (`swing` | `scalp`),
`userLanguage` (`en` | `zh` | `ja` | `ko` | `pt` | `es`) and `venue`
(`hyperliquid`). The output SHALL keep the plan fields (symbol, timeframe,
signal, trend, entry, currentPrice, stopLoss, takeProfit, partialTakeProfit,
rewardRatio, riskPercent, summary, reasons, priceLines and their labels) and
leave out Trend IQ's bookkeeping and drawing fields.

#### Scenario: Analyse BTC on the hourly chart
- **WHEN** a caller submits `{symbol: "BTC", timeRange: "1h"}`
- **THEN** the output carries a signal and entry, stop and target prices
- **AND** `analysisMeta` and `chartFigure` are not in the output

#### Scenario: A market name that is not Hyperliquid's is refused
- **WHEN** a caller submits `{symbol: "BTC/USDT", timeRange: "1h"}`
- **THEN** the run fails with `INVALID_INPUT` before any request is made
