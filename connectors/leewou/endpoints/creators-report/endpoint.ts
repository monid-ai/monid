import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zReportBody } from "./schema/inputs.ts";

/** POST /v1/creators/report — Get a creator report */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Creator Report",
        summary:
            "Full analytics for one creator: stats, growth, pricing, content, lookalikes and the audience breakdown.",
        description:
            "Everything about one Instagram, TikTok or YouTube creator: " +
            "profile, stats (followers, engagement rate, average likes, " +
            "views, comments), engagement benchmark against similar " +
            "accounts, 7 months of growth, estimated post pricing, " +
            "interests and brand affinity, hashtags, mentions and topics, " +
            "top, recent and sponsored posts, lookalike creators, and the " +
            "audience breakdown of followers and of engagers: countries, " +
            "cities, genders, ages, languages, interests, brands and " +
            "credibility (the share of real accounts). Takes a handle, a " +
            "profile link, a YouTube channel id, or a link to one of the " +
            "creator's posts. Use sections to return less, or format " +
            "summary for a compact digest of a few thousand tokens made for " +
            "agents. Answers at once when the report is fresh in Leewou's " +
            "index, otherwise in 4 to 10 seconds.",
        docsUrl:
            "https://api.leewou.com/docs#tag/creators/POST/v1/creators/report",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "65 credits. Free again for the same creator for 30 days.",
            "A creator analysed for the first time (or being refreshed) " +
            "answers 503 data_collecting: the report takes about 20 " +
            "minutes, the request starts it, and nothing is charged. Call " +
            "again in about 20 minutes.",
            "Audience credibility, cities, interests and brands are " +
            "Instagram only; engagers are likers on Instagram and " +
            "commenters on YouTube (none on TikTok).",
        ],
    },
    request: { method: "POST", path: "/creators/report" },
    input: { schema: { body: zReportBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "report",
            description:
                "65 Leewou credits; free again for the same creator for 30 days",
        },
        /** One report at Leewou's published 65. */
        estimate: () => ({ counts: { CREDIT: 65 } }),
    },
});
