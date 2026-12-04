import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCategoriesQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Mapsdata Business Categories",
        summary: "Resolve category text into supported business categories.",
        description: "Search Mapsdata's business-category catalog before " +
            "starting a discovery job. Returns matching canonical category " +
            "names and identifiers. Use the returned label as the `query` in " +
            "`mapsdata#lead-lists/search`. Free.",
        docsUrl:
            "https://api.mapsdata.io/docs#/public-api/categories_api_v1_categories_get",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/categories" },
    input: { schema: { queryParams: zCategoriesQuery } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
