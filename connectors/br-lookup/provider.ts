import { defineProvider } from "@shared/core";
import { z } from "zod";

/**
 * BR LOOKUP (https://brlookup.duckdns.org) — official public data from
 * Brazil and Argentina, plus public XRP Ledger facts, for AI agents. Sixty
 * synchronous GET endpoints on ONE host, no API key.
 *
 * PAYMENT: x402 v2, "exact" scheme, per call. An unpaid GET answers HTTP 402
 * with the payment options in the `PAYMENT-REQUIRED` header and in the body
 * (`accepts`). The caller retries with a signed `PAYMENT-SIGNATURE` header.
 * Options, in the order the server lists them: USDC on Base (`eip155:8453`,
 * settled by the Coinbase CDP facilitator), then the XRP Ledger mainnet
 * (`xrpl:0`) in RLUSD, USDC or XRP. The live catalog is
 * https://brlookup.duckdns.org/.well-known/x402 (prices, payTo, assets).
 * There is no key to inject, so `auth.inject` is a pass-through and the
 * credential shape is empty: whoever runs this connector must attach the
 * x402 payment at the transport (the same position an API key takes for
 * other providers).
 *
 * BILLING: one pool of US dollars. Every endpoint is flat PER_CALL at the
 * catalog price (US$0.001 to US$0.03); `provider.test.ts` pins all sixty
 * as a rate table, taken from the catalog on 2026-12-20. The server does not
 * charge when the upstream source cannot answer (402 is never settled, and a
 * failed upstream answers 409/503 before settlement), and the engine settles
 * zero usage on any non-2xx, so no `consolidate` is needed.
 */
export default defineProvider({
    name: "br-lookup",
    meta: {
        displayName: "BR LOOKUP",
        summary: "Official Brazil and Argentina public data, paid per call " +
            "with x402 (USDC on Base or the XRP Ledger).",
        description: "Official government data for Brazil and Argentina, " +
            "plus public XRP Ledger facts, one GET per answer. Brazil: " +
            "company checks by CNPJ (Receita Federal, TCU certificates, " +
            "CEIS/CNEP/CEPIM sanctions, forced-labor dirty list, CVM, ANS, " +
            "IBAMA, PGFN federal tax debt), CEP, Selic, IPCA, PTAX, " +
            "holidays, business days, IBGE municipalities, PNCP public " +
            "procurements, ANVISA, CMED and CNES health registries, EV " +
            "chargers, current weather (METAR) and 5-day forecast (INMET). " +
            "Argentina: official and market dollar (blue, MEP, " +
            "CCL), BCRA reserves, UVA/CER and policy rate, INDEC inflation, " +
            "wages, EMAE, baskets and tourism, ANSES, migration, crime " +
            "counts, provinces, CUIT checks, BCRA debtor files, RePET, EV " +
            "chargers, current weather and 5-day forecast (SMN). Flights: " +
            "indicative live fare search, one-way or round trip, Brazil, " +
            "Argentina and worldwide. Global: OFAC and UN sanctions name search and XRPL " +
            "account facts. Each response names its official source and " +
            "data date. Payment is x402 v2 per call: USDC on Base first " +
            "(Coinbase CDP facilitator), or RLUSD, USDC or XRP on the XRP " +
            "Ledger. There is no API key. Not credit scores, not medical " +
            "advice. Contact: brlookup@gmail.com.",
        homepageUrl: "https://brlookup.duckdns.org",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
        categories: ["government-data"],
        notes: [
            "Paid per call with x402 v2 (exact scheme): USDC on Base " +
            "(eip155:8453) first, or RLUSD, USDC or XRP on the XRP Ledger " +
            "(xrpl:0). An unpaid request answers HTTP 402 with the options " +
            "in the PAYMENT-REQUIRED header and the body.",
            "There is no API key. Prices run from US$0.001 to US$0.03 per " +
            "call and are listed at /.well-known/x402.",
            "A call whose official source is down is not charged: the " +
            "server answers 409 or 503 before settlement.",
            "Response field names keep the official Portuguese or Spanish " +
            "spelling; descriptions are in English.",
        ],
    },
    auth: {
        // No secret exists: payment is attached per request by the host.
        inject: ({ data }) => data.request,
        credentials: z.object({}),
    },
    request: { baseUrl: "https://brlookup.duckdns.org" },
    timeouts: { requestMs: 30_000, runMs: 45_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
