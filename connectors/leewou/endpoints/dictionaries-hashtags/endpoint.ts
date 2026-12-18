import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHashtagsQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/hashtags — Find hashtags */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Hashtags",
        summary: "Find hashtags for the Instagram and TikTok hashtag filters.",
        description:
            "Instagram and TikTok. Find hashtags by a word, with or without " +
            "#, to use in filters.content.hashtags and exclude_hashtags of " +
            "leewou#creators/search.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/hashtags",
        categories: ["influencers", "instagram", "tiktok"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/hashtags" },
    input: { schema: { queryParams: zHashtagsQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
