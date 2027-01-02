import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zYouTubeTranscriptBody } from "./schema/inputs.ts";

/** POST /v1/youtube/transcript — Extract YouTube video metadata and transcript */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry YouTube Transcript",
        summary:
            "Extract YouTube video metadata and timestamped transcript as clean Markdown for 1 credit.",
        description: "Fetches public YouTube video metadata and its full " +
            "timestamped transcript formatted as clean Markdown from a " +
            "video ID or watch/youtu.be URL.",
        docsUrl: "https://waterberry.prowisebr.com/docs#amazon",
        categories: ["youtube"],
        notes: [
            "1 credit per call ($0.00224 on Monid).",
        ],
    },
    request: { method: "POST", path: "/youtube/transcript" },
    input: { schema: { body: zYouTubeTranscriptBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "transcript lookup",
            description: "1 credit per YouTube transcript lookup",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});
