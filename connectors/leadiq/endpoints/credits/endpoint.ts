import { defineEndpoint, UsageModelKind } from "@shared/core";

/**
 * GET /v1/credits — the account's LeadIQ credit balance and what each
 * priced item costs it. Free. No input.
 */
export default defineEndpoint({
    meta: {
        displayName: "Credit Balance and Prices",
        summary:
            "Read the LeadIQ credit balance and the price of each priced item, for free.",
        description: "Returns the LeadIQ credit balance of the current " +
            "billing term (`available`, `used`) and a `prices` list: what " +
            "each priced item costs in LeadIQ credits and per what — a " +
            "person returned, an email found, a company matched, an " +
            "address verified. An item the plan does not price is left " +
            "out. Free, and takes no input.",
        docsUrl: "https://data.leadiq.com/docs",
        categories: ["people-enrichment"],
        notes: [
            "The balance and prices are LeadIQ's own, for the LeadIQ " +
            "account behind this connector. They are not the price of a " +
            "call made through this catalog.",
        ],
    },
    request: { method: "GET", path: "/v1/credits" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
