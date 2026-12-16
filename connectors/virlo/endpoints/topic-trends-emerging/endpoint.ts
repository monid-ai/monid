import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTopicTrendsEmergingQuery } from "./schema/inputs.ts";

/** GET /v1/topic-trends/emerging — today's new and rising topics. */
export default defineEndpoint({
    meta: {
        displayName: "Emerging Topic Trends",
        summary: "Topics just starting to take off on short-form video " +
            "today, by region, ranked by live momentum.",
        description: "Today's Topic Trends (shows, celebrities, memes, " +
            "sports moments, local events and news people are talking " +
            "about, read from curator accounts in each region) that are new " +
            "or rising, ranked by live momentum and refreshed about every 2 " +
            "hours. Each topic has a category and example videos. Filter by " +
            "region and category. Suited to catching a topic early; for all " +
            "of today's topics use virlo#v1/topic-trends/today, and for " +
            "video formats creators are copying use virlo#v1/content-trends.",
        docsUrl: "https://dev.virlo.ai/docs/topic-trends#get-emerging-topics",
        notes: ["25 credits per call."],
    },
    request: { method: "GET", path: "/v1/topic-trends/emerging" },
    input: { schema: { queryParams: zTopicTrendsEmergingQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
