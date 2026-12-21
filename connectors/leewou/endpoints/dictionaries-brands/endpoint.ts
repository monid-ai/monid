import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBrandsQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/brands — Find brands */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Brands",
        summary: "Find the brand ids the Instagram brand filters take.",
        description:
            "Instagram only. Find brands by part of their name, with the " +
            "ids the brand filters of leewou#creators/search take: " +
            "filters.creator.brands, filters.creator.sponsored_brands and " +
            "filters.audience.brands.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/brands",
        categories: ["influencers", "instagram"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/brands" },
    input: { schema: { queryParams: zBrandsQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
