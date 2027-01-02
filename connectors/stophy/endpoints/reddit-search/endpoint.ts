import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zRedditSearchBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `reddit/search` site tool. $0.001 per call that returns results; an empty list is free. */
export default defineEndpoint({
    endpoint: "/reddit/search",
    meta: {
        displayName: "Stophy Reddit Search",
        summary: "Find Reddit posts, communities or users.",
        description:
            "Find Reddit posts by topic, with title, text, score and comment count. Set `type` for communities or users, or `subreddit` to look in one place. For a post's comments, use `stophy#reddit/post`.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["reddit"],
        notes: ["$0.001 per call that returns results; an empty list is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zRedditSearchBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "reddit",
                    capability: "search",
                    options: data.input.body ?? {},
                },
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned at least one result",
            consumes: { credit: "default", amount: 0.001 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** An empty list is free. */
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.data.items");
            return {
                counts: {
                    RESULT: Array.isArray(found) && found.length > 0 ? 1 : 0,
                },
            };
        },
    },
});
