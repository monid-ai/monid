import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsLinkedinLinkedinCompanyPathParams,
    zGsLinkedinLinkedinCompanyQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/linkedin/companies/{company} (linkedin.company.get): 5 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Company Page",
        summary:
            "A LinkedIn company or showcase page: about, size, followers, locations, similar and affiliated pages, latest posts.",
        description:
            "A public LinkedIn company or showcase page by vanity name or URL: " +
            "name, industry, size, headquarters, description, website, follower " +
            "count, specialties and recent updates, read logged out.",
        docsUrl: "https://groundsocial.dev/linkedin-api",
        categories: ["linkedin"],
    },
    request: { method: "GET", path: "/linkedin/companies/{company}" },
    input: {
        schema: {
            pathParams: zGsLinkedinLinkedinCompanyPathParams,
            queryParams: zGsLinkedinLinkedinCompanyQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
