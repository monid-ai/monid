import { defineEndpoint } from "@shared/core";
import { zRequestsGetPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Data Request Status",
        summary:
            "Check the status and answer of a previously filed Isotach data request.",
        description:
            "Retrieve the current status (`answered`, `queued`, `ready`, or `declined`), value, unit, and citations for a `request_id` returned by `isotach#v1/requests`.",
        docsUrl: "https://docs.isotach.ai/reference/requests",
        categories: ["geospatial", "infrastructure"],
    },
    request: { method: "GET", path: "/v1/requests/{request_id}" },
    input: {
        schema: {
            pathParams: zRequestsGetPathParams,
        },
    },
});
