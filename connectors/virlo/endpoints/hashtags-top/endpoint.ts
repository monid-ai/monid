import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHashtagsTopQuery } from "./schema/inputs.ts";

/** GET /v1/hashtags — top hashtags for a date range. */
export default defineEndpoint({
    meta: {
        displayName: "Top Short-Form Hashtags",
        summary: "The most used hashtags on TikTok, Shorts and Reels for a " +
            "date range, with video counts and views.",
        description: "The top hashtags across TikTok, YouTube Shorts and " +
            "Instagram Reels combined for a date range of up to 3 months, " +
            "ranked by how many videos used them or by their total views. " +
            "Each hashtag carries its video count and total views. Suited " +
            "to seeing which hashtags dominate a period; for one hashtag's " +
            "numbers use virlo#v1/hashtags/{hashtag}/performance.",
        docsUrl:
            "https://dev.virlo.ai/docs/hashtags#top-hashtags-for-a-date-range",
        notes: [
            "5 credits per call (one page).",
            "A range over 3 months is a vendor 400, not charged.",
            "There is no page 2: `page` returns the same list and is " +
            "charged again.",
        ],
    },
    request: { method: "GET", path: "/v1/hashtags" },
    input: { schema: { queryParams: zHashtagsTopQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 5 },
        },
    },
});
