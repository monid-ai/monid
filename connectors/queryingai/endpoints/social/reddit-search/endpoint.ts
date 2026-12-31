import { defineEndpoint, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zRedditSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Reddit Search",
        summary:
            "Search public Reddit posts globally or within a subreddit, with scores, comment counts, authors, timestamps and post URLs.",
        description:
            "Search public Reddit discussions across all of Reddit or scoped " +
            "to a single subreddit, with sort order (relevance, hot, top, " +
            "new, comments), time window filter and up to 100 posts per call. " +
            "Returns structured JSON with title, body preview, subreddit, " +
            "author, score, comment count, publish time and canonical URL.",
        docsUrl: "https://docs.querying.ai/engines/social",
        categories: ["reddit"],
        notes: [
            "Billing: flat 0.5 credits per completed Reddit search regardless " +
            "of limit (1–100). Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/social/reddit/search" },
    input: { schema: { body: zRedditSearchBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "Reddit search",
            description: "flat 0.5 credits per completed Reddit search",
            consumes: { credit: "default", amount: 0.5 },
        },
    },
});
