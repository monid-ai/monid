import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTickerPathParams } from "../../schema/common.ts";

/** GET /companies/{ticker}/score: one company's score for both windows. */
export default defineEndpoint({
    meta: {
        displayName: "Quantral Company Score",
        summary: "One company's 24h and 7d signal score, tier and chips.",
        description: "Returns one company's 0-100 signal score for the " +
            "last 24 hours and 7 days, each with its tier word, the latest " +
            "explanation and price, and chips when they apply: the signal " +
            "insight (for example Turned positive or Split views, with how " +
            "many trusted voices lean each way today), insider buying in " +
            "the last 30 days, and high volatility. A null score means no " +
            "tracked mentions in that window, not a low score. Use Company " +
            "Signals for the posts behind the score.",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    /** The native path carries a {ticker} placeholder, which an endpoint
     *  identity cannot, so the identity is pinned here. */
    endpoint: "/companies/score",
    request: { method: "GET", path: "/companies/{ticker}/score" },
    input: { schema: { pathParams: zTickerPathParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
