import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCursorListQuery } from "../../schema/common.ts";

/** GET /v1/websites — the top retailers, cursor-paged. The vendor's
 *  `country` is not mirrored: it only scopes the commission rate the
 *  provider strips. */
export default defineEndpoint({
    meta: {
        displayName: "List Retailers",
        summary: "List top retailers, optionally only those selling given " +
            "categories, with cursor paging.",
        description: "A page of the top 5,000 retailer websites, best first, " +
            "optionally limited to those selling given categories. Returns " +
            "each retailer's website id, name, URL, logo URL, description " +
            "and countries under `items`, with a `next_cursor`. Free. Suited " +
            "to store pickers and to exploring where a category is sold; to " +
            "find one retailer by name use channel3#v1/websites/search.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/list-websites",
        notes: [
            "The vendor enables this list per account. An account without it " +
            "answers with an error and is not charged; " +
            "channel3#v1/websites/search and channel3#v1/websites/{website_id} " +
            "check specific retailers without it.",
            "Free. One run fetches one page (vendor default 20, max 100). For " +
            "the next page, re-run with `cursor` set to the output's " +
            "`next_cursor`, which is null on the last page.",
        ],
    },
    request: { method: "GET", path: "/v1/websites" },
    input: { schema: { queryParams: zCursorListQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
