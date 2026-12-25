import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zMapsdataSearchBody } from "../../lead-lists/search/schema/search.ts";

export default defineEndpoint({
    meta: {
        displayName: "Preview Mapsdata Business Search",
        summary:
            "Preview category and location pairs, available capacity, and starting balance requirements.",
        description: "Validate a proposed business search before submission. " +
            "Returns planned locations and category-city pairs, the result limit, " +
            "and balance requirements using the account's own billing units. " +
            "This endpoint does not submit a job or spend any balance.",
        docsUrl: "https://www.mapsdata.io/docs/endpoints/create-search",
        categories: ["maps"],
    },
    request: { method: "POST", path: "/businesses/search/preview" },
    input: { schema: { body: zMapsdataSearchBody } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
