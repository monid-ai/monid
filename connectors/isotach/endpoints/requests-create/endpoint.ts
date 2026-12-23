import { defineEndpoint } from "@shared/core";
import { zRequestsCreateBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Location Data Request",
        summary:
            "Ask any US location fact in plain English; answers immediately or queues a build.",
        description:
            "Ask any factual question about a US address or coordinate in plain English. If Isotach's catalog already answers it, returns the value immediately with citations (`status: 'answered'`). Otherwise queues a data-pipeline build (`status: 'queued'`) and returns a `request_id` you can poll via `isotach#v1/requests/{request_id}`. Prefer `isotach#v1/lookup` or `isotach#v1/parcels` when you already know the catalog layers or parcel fields you need.",
        docsUrl: "https://docs.isotach.ai/reference/requests",
        categories: ["geospatial", "infrastructure"],
    },
    request: { method: "POST", path: "/v1/requests" },
    input: {
        schema: {
            body: zRequestsCreateBody,
        },
    },
});
