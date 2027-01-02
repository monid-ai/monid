import { defineProvider, presets } from "@shared/core";

/**
 * Crawlora (crawlora.net) — public web data as JSON. Twelve synchronous
 * GETs on one host with one `x-api-key`: SofaScore, TradingView, Rotten
 * Tomatoes, JustWatch, Vivid Seats, Flightradar24, TCGplayer, StockX, and
 * company enrichment. Vendor docs: https://crawlora.net/docs; OpenAPI:
 * https://api.crawlora.net/swagger/doc.json.
 *
 * ENVELOPE. Every answer is `{code, msg, data}`; `code` repeats the HTTP
 * status. It is relayed unchanged.
 *
 * BILLING. A fixed number of credits per 2xx, by endpoint
 * (https://crawlora.net/pricing). Measured 2026-12-28 on a metered account
 * against `GET /billing/me` before and after each call. A search that
 * matches nothing is a billed 200; a lookup that matches nothing is a free
 * 404; every other non-2xx is free. The charge is also stated in the
 * `X-Credit-Cost` response header, which the usage hooks do not see, so
 * there is no `consolidate` and the flat fold settles.
 *
 * ERRORS. `{code, msg, data}` with the reason as a string in `data`. 400 and
 * 404 are about the call and keep the vendor's words. Any other status is
 * about the operator's account or the service and becomes a neutral
 * `provider_unavailable`.
 */
export default defineProvider({
    name: "crawlora",
    meta: {
        displayName: "Crawlora",
        summary: "Sports, markets, film, tickets, flights, collectibles " +
            "and company data from public websites as JSON.",
        description: "Structured JSON from public websites: live matches " +
            "and team search from SofaScore; symbol search, quotes and " +
            "technical ratings from TradingView; critic scores from Rotten " +
            "Tomatoes; where to stream a title from JustWatch; events and " +
            "ticket prices from Vivid Seats; flight and aircraft lookup from " +
            "Flightradar24; trading card prices from TCGplayer; resale " +
            "prices from StockX; and company enrichment by domain. Each " +
            "endpoint costs a fixed number of credits per successful call.",
        homepageUrl: "https://crawlora.net",
        docsUrl: "https://crawlora.net/docs",
        categories: [
            "sports",
            "equities",
            "entertainment",
            "events",
            "flights",
            "collectibles",
            "company-enrichment",
        ],
        notes: [
            "Every answer is {code, msg, data}; read the result from data.",
            "A search that matches nothing returns 200 with an empty list " +
            "and is billed. A lookup that matches nothing returns 404 and " +
            "is not. No other error is billed.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.crawlora.net/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { credits: { default: { label: "Crawlora credits" } } },
    output: {
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.code");
            const reason = utils.json.optionalGet(data.output, "$.data");
            if (code !== 400 && code !== 404) {
                return {
                    code: "provider_unavailable",
                    message: "Service temporarily unavailable. Retry later.",
                };
            }
            return {
                code: code === 400 ? "bad_request" : "not_found",
                message: typeof reason === "string" && reason !== ""
                    ? reason
                    : "Crawlora API error",
            };
        },
    },
});
