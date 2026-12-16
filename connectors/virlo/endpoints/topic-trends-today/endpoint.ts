import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTopicTrendsTodayQuery } from "./schema/inputs.ts";

/** GET /v1/topic-trends/today — what people are talking about today. */
export default defineEndpoint({
    meta: {
        displayName: "Today's Topic Trends",
        summary: "Today's ranked short-form Topic Trends for a region, " +
            "filterable by category.",
        description: "What people are talking about on TikTok, YouTube " +
            "Shorts and Instagram Reels today, for one region (global, US, " +
            "Canada, Brazil, UK, France, Australia, Singapore): a ranked " +
            "list of topics, each with a name, category, momentum and " +
            "example videos checked against the topic (one per creator). " +
            "Filter to or exclude categories: entertainment, memes, sports, " +
            "fashion_beauty, gaming_tech, lifestyle, politics, news. Topic " +
            "Trends are subjects to talk about; for video formats creators " +
            "are copying use virlo#v1/content-trends, and for example " +
            "videos on a topic use virlo#v1/search/videos.",
        docsUrl: "https://dev.virlo.ai/docs/topic-trends#get-todays-topics",
        notes: [
            "25 credits per call.",
            "Topics not categorised yet are left out whenever a category " +
            "filter is set.",
        ],
    },
    request: { method: "GET", path: "/v1/topic-trends/today" },
    input: { schema: { queryParams: zTopicTrendsTodayQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
