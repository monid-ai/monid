import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLocationsQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Mapsdata Locations",
        summary:
            "Browse or search for country, region, and city IDs for business search.",
        description:
            "Browse countries by default, pass a parent ID to browse its children, " +
            "or search by name with a country code or parent. Use returned IDs in " +
            "location_scope.include and location_scope.exclude. Pass next_offset back as offset for the next page.",
        docsUrl: "https://www.mapsdata.io/docs/endpoints/get-locations",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/businesses/search/locations" },
    input: { schema: { queryParams: zLocationsQuery } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
