import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedditPostBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `reddit/post` site tool. $0.001 per call; an error or a 404 is free. */
export default defineEndpoint({
    endpoint: "/reddit/post",
    meta: {
        displayName: "Stophy Reddit Post",
        summary: "Read one Reddit post with its comments.",
        description:
            "Read one Reddit post in `post` and its comments in `items`. `next_cursor` gets more comments.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["reddit"],
        notes: ["$0.001 per call; an error or a 404 is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zRedditPostBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "reddit",
                    capability: "post",
                    options: data.input.body ?? {},
                },
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
