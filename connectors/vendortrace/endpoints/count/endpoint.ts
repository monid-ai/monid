import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountQueryParams } from "./schema/inputs.ts";

/** GET /v1/discover/count — the free size check before a reverse lookup. */
export default defineEndpoint({
    meta: {
        displayName: "Count Companies by Signals",
        summary: "Free: count companies matching signal filters before " +
            "building a prospect list.",
        description: "Free. Sizes a segment before you pay for " +
            "vendortrace#v1/discover: takes the same signal filters " +
            "(technographics, hiring triggers, pricing motion, ad " +
            "channels, AI-search readiness, local-business adoption " +
            "gaps) and returns total_matches without returning any " +
            "company. Use it to tune a filter set, or to learn that a " +
            "combination matches nothing. meta.excluded_unobserved " +
            "says how many companies matched the other filters but " +
            "were left out because a filtered signal has not been " +
            "read for them yet. Counts cover VendorTrace's shared " +
            "index, which is not a complete company database. Will " +
            "not: return the companies (use vendortrace#v1/discover) " +
            "or read a company you name (use vendortrace#v1/stack).",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
        notes: [
            "Free on every call.",
            "A boolean filter set to true matches companies where the " +
            "signal was observed; false matches companies where it was " +
            "observed absent. A company whose signal has not been read " +
            "matches neither, so the true and false counts can add up " +
            "to less than the index.",
        ],
    },
    request: { method: "GET", path: "/v1/discover/count" },
    input: { schema: { queryParams: zCountQueryParams } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
