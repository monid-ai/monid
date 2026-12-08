import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTickerPathParams } from "../../schema/common.ts";
import { zCompanySignalsQueryParams } from "./schema/inputs.ts";

/** GET /companies/{ticker}/signals: the posts and filings behind a score. */
export default defineEndpoint({
    meta: {
        displayName: "Quantral Company Signals",
        summary:
            "The posts and filings behind a company's score, newest first.",
        description: "Returns up to 50 of a company's most recent tracked " +
            "mentions: posts from X, Reddit, Substack, YouTube shows and " +
            "Korean blogs, plus insider and Congress trade filings, each " +
            "with its sentiment, an excerpt, the source and the author's " +
            "verified track record where known. Optionally scoped to one " +
            "calendar month. Excerpts are their authors' opinions.",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    endpoint: "/companies/signals",
    request: { method: "GET", path: "/companies/{ticker}/signals" },
    input: {
        schema: {
            pathParams: zTickerPathParams,
            queryParams: zCompanySignalsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
