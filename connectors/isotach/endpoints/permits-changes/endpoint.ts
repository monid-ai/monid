import { defineEndpoint } from "@shared/core";
import { zPermitsChangesQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Poll Permit Changes",
        summary:
            "Poll new and updated US construction permits since a timestamp or cursor.",
        description:
            "Incrementally fetch newly filed or status-changed construction permits since an ISO timestamp (`since`) or opaque pagination `cursor`, optionally scoped by `state`, `county_fips`, `authority_id`, or `event_type`.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "GET", path: "/v1/permits/changes" },
    input: {
        schema: {
            queryParams: zPermitsChangesQueryParams,
        },
    },
});
