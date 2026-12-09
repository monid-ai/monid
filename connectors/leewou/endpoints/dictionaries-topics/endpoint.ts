import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTopicsQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/topics — Find topic tags */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Topics",
        summary:
            "Find the topic tags filters.content.topics takes, per platform.",
        description: "Find topic tags by a word, with or without #: the tags " +
            "filters.content.topics in leewou#creators/search takes. Each " +
            "platform has its own vocabulary, and a tag that is not in it " +
            "is refused, so look tags up here first. Start with one broad " +
            "tag and narrow with bio, location or hashtags.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/topics",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/topics" },
    input: { schema: { queryParams: zTopicsQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
