import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "Get Mapsdata Account",
        summary:
            "Check the billing model, spendable balances, and job limits for the API key.",
        description:
            "Use billing_model from this free lookup on both paid submission endpoints. " +
            "Credit accounts report enrichment credits and available discoveries separately. " +
            "Usage-Based accounts report a prepaid dollar balance in usage.balance_usd.",
        docsUrl: "https://www.mapsdata.io/docs/endpoints/get-account",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/account" },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
