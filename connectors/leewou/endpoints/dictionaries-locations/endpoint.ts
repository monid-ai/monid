import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLocationsQueryParams } from "./schema/inputs.ts";

/** GET /v1/dictionaries/locations — Find locations */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Locations",
        summary:
            "Find the location ids the creator and audience location filters take.",
        description:
            "Find countries, regions and cities by name, with the ids the " +
            "location filters of leewou#creators/search take " +
            "(filters.creator.locations and filters.audience.locations). " +
            "TikTok and YouTube match countries only, so only countries " +
            "come back there. Those filters also accept a place by name; " +
            "this is for checking a place and getting its exact id.",
        docsUrl:
            "https://api.leewou.com/docs#tag/dictionaries/GET/v1/dictionaries/locations",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/dictionaries/locations" },
    input: { schema: { queryParams: zLocationsQueryParams } },
    /** Free: Leewou charges nothing for lookups and dictionaries. */
    usage: { model: { kind: UsageModelKind.FREE } },
});
