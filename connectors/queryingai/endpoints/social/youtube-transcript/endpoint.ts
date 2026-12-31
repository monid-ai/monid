import { defineEndpoint, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zYoutubeTranscriptBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "YouTube Transcript",
        summary:
            "Fetch timestamped captions and full transcript text for any public YouTube video by video ID or URL.",
        description:
            "Retrieve structured, timestamped transcript segments and full " +
            "caption text for a public YouTube video, with optional language " +
            "preference order, manual vs. auto-generated selection, track " +
            "filtering and segment cap. Returns available caption tracks " +
            "alongside the selected transcript.",
        docsUrl: "https://docs.querying.ai/engines/social",
        categories: ["youtube"],
        notes: [
            "Billing: flat 0.5 credits per completed transcript read. Failed " +
            "tasks and non-2xx responses cost 0 credits.",
            "Send either videoId or url.",
        ],
    },
    request: { method: "POST", path: "/social/youtube/transcript" },
    input: { schema: { body: zYoutubeTranscriptBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "YouTube transcript",
            description: "flat 0.5 credits per completed YouTube transcript",
            consumes: { credit: "default", amount: 0.5 },
        },
    },
});
