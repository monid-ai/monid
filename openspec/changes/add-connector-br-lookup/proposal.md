# Proposal: add-connector-br-lookup

## Why

BR LOOKUP (https://brlookup.duckdns.org, contact brlookup@gmail.com)
serves official public data from Brazil and Argentina, plus public XRP
Ledger facts, to AI agents: company checks by CNPJ (Receita Federal, TCU,
CEIS/CNEP/CEPIM, forced-labor list, CVM, ANS, IBAMA, PGFN), CEP, Selic,
IPCA, PTAX, holidays, Argentine official and market dollar, BCRA, INDEC,
ANSES, OFAC and UN sanctions name search, ANVISA/CMED/CNES health
registries, EV chargers, current weather and forecasts for both countries
(METAR/INMET, SMN) and indicative flight fares. Every route is one synchronous GET with a flat
price per call. Agents that use Monid today have no source for these
datasets.

## What Changes

- **connectors/br-lookup** — 60 synchronous GET endpoints against
  `https://brlookup.duckdns.org`, one pool of US dollars, every
  endpoint `PER_CALL` at the catalog price (US$0.001 to US$0.03; the rate
  table is pinned in `provider.test.ts`, read from
  `/.well-known/x402` on 2026-12-20).
- **Payment is x402 v2, not an API key.** An unpaid GET answers HTTP 402
  with the options in the `PAYMENT-REQUIRED` header and the body. The
  server accepts USDC on Base (`eip155:8453`, Coinbase CDP facilitator)
  and RLUSD, USDC or XRP on the XRP Ledger (`xrpl:0`). The provider
  declares an empty credential shape and a pass-through `auth.inject`;
  attaching the signed `PAYMENT-SIGNATURE` is the host's job. This is the
  one point where the connector asks Monid for a decision (see Open
  questions).
- **Identities are the vendor's paths** (`br-lookup#v1/cnpj/{cnpj}`);
  no def pins `endpoint:`.
- **Category**: the existing `government-data` leaf. No new leaf.
- **Strict input mirrors** shared in `connectors/br-lookup/schema/common.ts`.
  Single-field bounds the server enforces (digit counts, ISO dates, years,
  UF, XRPL address shape) are in the schema; cross-field rules (lat with
  lon, "at least one of nombre/documento") are in `meta.notes` or the
  description and enforced by the server's 4xx, which settles at zero.
- **No `usage.consolidate`.** The responses carry no meter; the engine
  settles zero on any non-2xx, and the server never settles a payment when
  its official source cannot answer (it returns 409 or 503 first).
- **Tests**: one table-driven `provider.test.ts` for the 60 endpoints (rate
  table, shared auth fn, estimate, unpaid 402 replay with the exact wire
  URL, input gates with passing twins), the litescrape/channel3 layout, not
  60 near-identical endpoint files.

## Non-goals

- No 200 fixture. A 200 requires a settled x402 payment, which the
  recorder cannot attach, and a hand-written body would be invented
  vendor traffic. The only fixture is the real unpaid 402.
- No live tests: there is no credential to gate them on.
- The vendor's MCP server, skill and agent card are out of scope.

## Open questions for Monid

- How should the hosted platform pay an x402 route? We assumed a
  broker-side wallet that signs the chosen `accepts` entry and settles the
  catalog price from the `default` dollars pool.
- Is an empty `credentials` object acceptable for a keyless provider, or
  is there a preferred shape?
