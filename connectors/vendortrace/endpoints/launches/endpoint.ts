import { defineEndpoint } from "@shared/core";
import { zLaunchesQueryParams } from "./schema/inputs.ts";

/** GET /v1/launches — recent product launches. Inherits the provider's
 *  $0.02 non-empty page. */
export default defineEndpoint({
    meta: {
        displayName: "Find Recent Product Launches",
        summary: "Recent B2B product launches from YC, Show HN, GitHub and " +
            "Product Hunt, with signals.",
        description: "Find newly launched B2B companies for a prospect list: " +
            "launches announced on Y Combinator, Show HN, GitHub or " +
            "Product Hunt. $0.02 per non-empty page; an empty page is " +
            "free. Each row has the launch title, link and date, the " +
            "company name and domain when known, and a traction " +
            "score (points, stars or team size). A launch may " +
            "include a public handle for the submitter or " +
            "repository owner. Filter by source, recency up to 180 " +
            "days, traction, AI adoption, advertising, marketing " +
            "automation and distribution-gap score. Unread signals " +
            "are null, never false. Coverage is limited to those " +
            "four sources. Next: vendortrace#v1/stack on the " +
            "launch's domain.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-news"],
        notes: [
            "$0.02 per page that returns at least one launch. An empty " +
            "page is free.",
        ],
    },
    request: { method: "GET", path: "/v1/launches" },
    input: { schema: { queryParams: zLaunchesQueryParams } },
});
