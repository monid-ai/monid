import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

/** GET /stories: machine-written stories about bursts of chatter. */
export default defineEndpoint({
    meta: {
        displayName: "Quantral Stories",
        summary:
            "What investors are talking about right now, as short stories.",
        description: "Returns this week's stories: short summaries of a " +
            "burst of chatter around one company or a pair, refreshed " +
            "every two hours, current ones first. Each has a headline, a " +
            "two to three sentence summary, a kind (New, Divided, Rising, " +
            "Trending), the companies, the most active authors and post " +
            "counts. Stories summarise what people posted; they are not " +
            "news reports.",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/stories" },
    input: {
        schema: {
            queryParams: z.object({
                week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
                    .describe(
                        "Any date (YYYY-MM-DD) in the Monday to Sunday week " +
                            "to return. Default: this week.",
                    ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
