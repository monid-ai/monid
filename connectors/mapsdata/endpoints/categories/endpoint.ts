import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCategoriesQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Mapsdata Business Categories",
        summary: "Browse or search Google Business Profile categories.",
        description: "Browse the category catalog or filter it by name. " +
            "Pass returned category_key values in mapsdata#businesses/search. " +
            "Use page, page_size, and has_more to page through results.",
        docsUrl: "https://www.mapsdata.io/docs/endpoints/get-categories",
        categories: ["maps"],
    },
    request: { method: "GET", path: "/categories" },
    input: { schema: { queryParams: zCategoriesQuery } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
