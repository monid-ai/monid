import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokTranscriptBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `tiktok/transcript` site tool. $0.001 per call; an error or a 404 is free. */
export default defineEndpoint({
    endpoint: "/tiktok/transcript",
    meta: {
        displayName: "Stophy TikTok Transcript",
        summary: "Get what is said in one TikTok video.",
        description:
            "Get a TikTok video's words as full `text` and as `segments` with start and end times. A video without captions is a free 404.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["tiktok"],
        notes: ["$0.001 per call; an error or a 404 is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zTiktokTranscriptBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "tiktok",
                    capability: "transcript",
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
