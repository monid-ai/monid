import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinkedinGetProfileQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Get Profile",
        summary:
            "Returns a public member profile with its jobs, schools, skills, posts, articles, recommendations and similar people.",
        description:
            "Returns a public member profile with its jobs, schools, skills, posts, articles, recommendations and similar people. Missing profiles return 404. The logged-out page can mask the headline, About, connections (`500+`), job titles and dates.",
        docsUrl: "https://tapline.sh/docs/linkedin",
        categories: ["linkedin"],
    },
    endpoint: "/linkedin/profile",
    request: { method: "GET", path: "/v1/linkedin/profile" },
    input: { schema: { queryParams: zLinkedinGetProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
