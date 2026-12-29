import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeTranscriptBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `youtube/transcript` site tool. $0.001 per call; an error or a 404 is free. */
export default defineEndpoint({
    endpoint: "/youtube/transcript",
    meta: {
        displayName: "Stophy YouTube Transcript",
        summary: "Get what is said in one YouTube video.",
        description:
            "Get a YouTube video's words as full `text` and as `segments` with start and end times. The video needs captions; one without them is a free 404.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["youtube"],
        notes: ["$0.001 per call; an error or a 404 is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zYoutubeTranscriptBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "youtube",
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
