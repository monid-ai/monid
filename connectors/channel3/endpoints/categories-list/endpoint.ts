import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCategoryListQuery } from "./schema/inputs.ts";

/** GET /v1/categories — the category tree, page by page. */
export default defineEndpoint({
    meta: {
        displayName: "List Product Categories",
        summary: "List product categories page by page, optionally only the " +
            "top-level ones.",
        description: "A page of the full product category tree, or only its " +
            "roots. Returns each category's slug, title and hierarchy path " +
            "under `items`, with `page`, `page_size` and `total`. Free. " +
            "Suited to category navigation and mapping the catalog's " +
            "taxonomy; to find one category by name use " +
            "channel3#v1/categories/search.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/list-categories",
        notes: [
            "Free. Page-number paging: re-run with `page` + 1 until " +
            "`page` x `page_size` reaches `total`.",
        ],
    },
    request: { method: "GET", path: "/v1/categories" },
    input: { schema: { queryParams: zCategoryListQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
