import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLocationsQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Mapsdata Locations",
        summary: "Resolve location text into supported Mapsdata locations.",
        description: "Search Mapsdata's location catalog before starting a " +
            "business discovery job. Returns matching cities, regions, and " +
            "countries with stable labels and identifiers. Use the returned " +
            "location label in `mapsdata#lead-lists/search`. Free.",
        docsUrl:
            "https://api.mapsdata.io/docs#/public-api/locations_api_v1_locations_get",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/locations" },
    input: { schema: { queryParams: zLocationsQuery } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
