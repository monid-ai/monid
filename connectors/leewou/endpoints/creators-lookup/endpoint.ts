import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLookupQueryParams } from "./schema/inputs.ts";

/** GET /v1/creators/lookup — Look up creators by handle or name */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Creator Lookup",
        summary:
            "Find creators whose handle or name starts with a few letters.",
        description:
            "Typeahead over Leewou's index of Instagram, TikTok or YouTube " +
            "creators: up to 10 creators whose handle or name starts with " +
            "the query, with id, handle, name, picture, followers and " +
            "verified status. Use it to confirm a handle before a paid " +
            "call, or to pick the account to pass to similar_to or " +
            "filters.content.mentions in leewou#creators/search.",
        docsUrl:
            "https://api.leewou.com/docs#tag/discovery/GET/v1/creators/lookup",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/creators/lookup" },
    input: { schema: { queryParams: zLookupQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
