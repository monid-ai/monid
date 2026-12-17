import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCursorListQuery } from "../../schema/common.ts";

/** GET /v1/brands — the top brands, cursor-paged. The vendor's `country` is
 *  not mirrored: it only scopes the commission rate the provider strips. */
export default defineEndpoint({
    meta: {
        displayName: "List Brands",
        summary: "List top brands, optionally only those selling given " +
            "categories, with cursor paging.",
        description: "A page of the top 5,000 brands, best first, optionally " +
            "limited to brands selling given categories. Returns each " +
            "brand's id, name, logo URL and description under `items`, with " +
            "a `next_cursor`. Free. Suited to brand pickers and to exploring " +
            "who sells in a category; to find one brand by name use " +
            "channel3#v1/brands/search.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/list-brands",
        notes: [
            "Free. One run fetches one page (vendor default 20, max 100). For " +
            "the next page, re-run with `cursor` set to the output's " +
            "`next_cursor`, which is null on the last page.",
        ],
    },
    request: { method: "GET", path: "/v1/brands" },
    input: { schema: { queryParams: zCursorListQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
