import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInterestsQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/interests — List interests */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Interests",
        summary:
            "The interest ids the Instagram creator and audience interest filters take.",
        description:
            "Instagram only. Every interest category (Clothes, Shoes, " +
            "Handbags & Accessories; Camera & Photography…) with the id the " +
            "interest filters of leewou#creators/search take: " +
            "filters.creator.interests and filters.audience.interests.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/interests",
        categories: ["influencers", "instagram"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/interests" },
    input: { schema: { queryParams: zInterestsQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
