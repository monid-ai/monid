import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zNoQuery, zSearchCreatorsBody } from "./schema/inputs.ts";

/** POST /v1/search/creators — find creators in Virlo's library. */
export default defineEndpoint({
    meta: {
        displayName: "Search Short-Form Creators",
        summary: "Find TikTok, YouTube Shorts and Instagram Reels creators " +
            "by what they post, their bio, followers and account type.",
        description: "One page of up to 25 creators from Virlo's library " +
            "of TikTok, YouTube Shorts and Instagram Reels accounts, by " +
            "what their videos are about, a word in their bio, platform, " +
            "follower range and account type (person or brand). Ranked by " +
            "top performing by default: their typical video against their " +
            "audience size, so a small account that reliably outperforms " +
            "is not buried under large ones. Each creator carries their " +
            "profile URL, followers, bio, median and top views, breakout " +
            "videos, last post date, main category and, with `topics`, how " +
            "many of their videos are on topic. Suited to influencer " +
            "discovery and creator shortlists; for videos use " +
            "virlo#v1/search/videos.",
        docsUrl: "https://dev.virlo.ai/docs/search#search-creators",
        notes: [
            "Send `topics`, `bio_keywords` or `creator_type`; a search with " +
            "none of them is a vendor 400, not charged.",
            "One run is one page of 25. For the next page, re-run with " +
            "`page` (up to 40); `data.has_more` says whether there is one.",
            "Five credits per page that holds results, whatever the count; " +
            "an empty page is free.",
        ],
    },
    request: { method: "POST", path: "/v1/search/creators" },
    input: {
        schema: { body: zSearchCreatorsBody, queryParams: zNoQuery },
        /** Always the shared library, the vendor's only scope today. */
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
                "one creator, whatever the count; an empty page is free",
            consumes: { credit: "default", amount: 5 },
        },
        /** One page per run: the hold is one page, settled 0|1 below. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** 1 when the raw body holds a creator, else 0. */
        evidence: ({ data, utils }) => {
            const creators = utils.json.optionalGet(
                data.output,
                "$.data.creators",
            );
            const any = Array.isArray(creators) && creators.length > 0;
            return { counts: { RESULT: any ? 1 : 0 } };
        },
    },
});
