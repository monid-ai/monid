import { defineEndpoint } from "@shared/core";
import { zLinkedinCompanyPostsQueryParams } from "./schema/inputs.ts";

/** GET /linkedin/company/posts — LinkedIn Company Posts. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Company Posts",
        summary:
            "Get the public posts of a LinkedIn company page: text, date, reactions, comments, reposts, media and links.",
        description:
            "Get the recent public posts of a company from its LinkedIn landing page: title, text, date, reaction, comment and repost counts, media, links, hashtags, mentions and the post URL. LinkedIn does not serve the full feed without login, so the response states its source and the number of posts it could read. Suited to brand and competitor monitoring. Get the company itself with scrappa#linkedin/company.",
        docsUrl: "https://scrappa.co/docs/linkedin-api/linkedin_company_posts",
        categories: ["linkedin", "company-enrichment"],
        notes: [
            "`slug` is the company slug from `linkedin.com/company/<slug>`, for example `microsoft`, not the brand name. Only the posts LinkedIn shows anonymously are returned.",
        ],
    },
    request: { method: "GET", path: "/linkedin/company/posts" },
    input: {
        schema: {
            queryParams: zLinkedinCompanyPostsQueryParams,
        },
    },
});
