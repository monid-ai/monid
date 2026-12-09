import { defineEndpoint } from "@shared/core";
import { zFacebookPageQueryParams } from "./schema/inputs.ts";

/** GET /facebook/page — Facebook Page. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Page",
        summary:
            "Get a public Facebook page by handle: name, category, description, URL and follower counts.",
        description:
            "Get the identity of a public Facebook page from its handle: page name, ID, category, description, canonical URL, picture, locale and the follower and talking-about counts. Suited to brand and competitor research. Get the page's recent posts with scrappa#facebook/profile/feed.",
        docsUrl: "https://scrappa.co/docs/facebook-api/facebook_page",
        categories: ["facebook", "company-enrichment"],
        notes: [
            "`handle` is the part after facebook.com/, without the @. Counters Facebook does not show can be null.",
        ],
    },
    request: { method: "GET", path: "/facebook/page" },
    input: {
        schema: {
            queryParams: zFacebookPageQueryParams,
        },
    },
});
