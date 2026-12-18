import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTopSignalsQueryParams } from "./schema/inputs.ts";

/** GET /signals/top: the companies with the strongest, most credible chatter. */
export default defineEndpoint({
    meta: {
        displayName: "Quantral Top Signals",
        summary:
            "Companies with the strongest and most credible market conversation now.",
        description: "Ranks companies by Quantral's 0-100 signal score for " +
            "the last 24 hours or 7 days, highest first. Each entry has the " +
            "score, a tier word (Exceptional, Strong, Moderate, Weak, " +
            "Negative), a one-line explanation of what drove it, the latest " +
            "price and daily move. The score measures how strong and " +
            "credible the conversation is, weighted by each author's " +
            "verified track record; it is not a price prediction. Use " +
            "Company Score for one named company instead.",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/signals/top" },
    input: { schema: { queryParams: zTopSignalsQueryParams } },
    usage: {
        /** $0.01 per call, Quantral's published price (x-price-usd). */
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
