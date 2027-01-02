import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zYoutubeSearchBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `youtube/search` site tool. $0.001 per call that returns results; an empty list is free. */
export default defineEndpoint({
    endpoint: "/youtube/search",
    meta: {
        displayName: "Stophy YouTube Search",
        summary: "Find YouTube videos, shorts, channels or playlists.",
        description:
            "Find YouTube videos by topic, with title, link, channel, length and views. Set `type` for shorts, channels or playlists. For what is said in a video, use `stophy#youtube/transcript`.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["youtube"],
        notes: ["$0.001 per call that returns results; an empty list is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zYoutubeSearchBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "youtube",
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
