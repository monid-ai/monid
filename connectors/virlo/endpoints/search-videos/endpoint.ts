import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zNoQuery, zSearchVideosBody } from "./schema/inputs.ts";

/** POST /v1/search/videos — search Virlo's library of analyzed videos. */
export default defineEndpoint({
    meta: {
        displayName: "Search Short-Form Videos",
        summary: "Find TikTok, YouTube Shorts and Instagram Reels videos by " +
            "topic and look, ranked by Virality Score.",
        description: "One page of up to 25 short-form videos from Virlo's " +
            "library of analyzed TikTok, YouTube Shorts and Instagram Reels " +
            "posts, matching topics in plain words, what is on screen " +
            "(faceless, talking head, UGC), platform, posting dates, creator " +
            "follower range, views, likes, engagement rate, region, " +
            "language, creator type and tagged place. Ranked by Virality " +
            "Score by default: how far a video outperformed its creator's " +
            "following, so a breakout from a small account is not buried " +
            "under a big account's baseline. Each video carries its URL, " +
            "creator, counts, Virality Score and Virlo's analysis (format, " +
            "hook, visual style). The answer also describes every match: " +
            "totals, top creators, formats, hook types and posting by week. " +
            "Photo carousels come back as a separate list when asked for. " +
            "For what people are talking about use virlo#v1/topic-trends/" +
            "today; for formats creators are copying use virlo#v1/content-" +
            "trends.",
        docsUrl: "https://dev.virlo.ai/docs/search#search-videos",
        notes: [
            "Send at least `topics` or `looks_like` (or a narrowing filter); " +
            "a search with nothing to narrow it is a vendor 400, not charged.",
            "One run is one page of 25. For the next page, re-run with " +
            "`cursor` set to the output's `data.next_cursor` (null on the " +
            "last page), or set `page` (up to 40).",
            "Five credits per page that holds results, whatever the count; " +
            "an empty page is free.",
            "`data.applied` and `data.not_applied` say which filters the " +
            "search used; `data.thin` is true under 10 matches.",
        ],
    },
    request: { method: "POST", path: "/v1/search/videos" },
    input: {
        schema: { body: zSearchVideosBody, queryParams: zNoQuery },
        /** Always the shared library: never the vendor account's own
         *  research (see schema/inputs.ts). */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                scope: "virlo_library",
            }),
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description: "five credits per library page that holds at least " +
                "one video or slideshow, whatever the count; an empty page " +
                "is free",
            consumes: { credit: "default", amount: 5 },
        },
        /** One page per run: the hold is one page, settled 0|1 below. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** 1 when the raw body holds a video or a slideshow, else 0. */
        evidence: ({ data, utils }) => {
            const videos = utils.json.optionalGet(data.output, "$.data.videos");
            const slides = utils.json.optionalGet(
                data.output,
                "$.data.slideshows.items",
            );
            const any = (Array.isArray(videos) && videos.length > 0) ||
                (Array.isArray(slides) && slides.length > 0);
            return { counts: { RESULT: any ? 1 : 0 } };
        },
    },
});
