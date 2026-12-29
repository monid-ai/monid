import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCategoriesQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/categories — Find Instagram account categories */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Instagram Categories",
        summary:
            "Find the Instagram account categories filters.creator.category takes.",
        description:
            "Instagram only. The account categories shown under a profile's " +
            "name (Fitness Trainer, Makeup Artist…) containing a word, or " +
            "the most common ones without a query: the values " +
            "filters.creator.category in leewou#creators/search takes.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/categories",
        categories: ["influencers", "instagram"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/categories" },
    input: { schema: { queryParams: zCategoriesQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
