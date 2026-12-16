import { defineEndpoint } from "@shared/core";
import { zPinterestSearchQueryParams } from "./schema/inputs.ts";

/** GET /pinterest/search — Pinterest Pin Search. */
export default defineEndpoint({
    meta: {
        displayName: "Pinterest Pin Search",
        summary:
            "Search Pinterest pins by keyword: title, description, images, pinner, board, saves and link.",
        description:
            "Search Pinterest for pins by keyword: pin ID and URL, title, description, image URLs, the outbound link and domain, pinner, board, creation time, dominant colour, video flag, saves, likes and comments and the alt text, with a bookmark for the next page. Suited to trend and visual-inspiration research and to finding product pins.",
        docsUrl: "https://scrappa.co/docs/pinterest-api/pinterest_search",
        categories: ["social-media", "image-search"],
        notes: [
            "`query` is required. `limit` is up to 250 but Pinterest may return another number. Pass the `nextBookmark` of a response as `bookmark` for the next page.",
        ],
    },
    request: { method: "GET", path: "/pinterest/search" },
    input: {
        schema: {
            queryParams: zPinterestSearchQueryParams,
        },
    },
});
