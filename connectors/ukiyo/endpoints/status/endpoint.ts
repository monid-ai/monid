import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { purchaseId } from "../../schema/inputs.ts";
export default defineEndpoint({
    endpoint: "/gpu/status/{id}",
    meta: {
        displayName: "GPU status",
        summary:
            "Owned purchase action; native transport supplies scoped tokens and reconciles confirmed refunds without rebilling.",
        categories: ["gpu-compute"],
    },
    resources: { reads: [{ id: "ukiyo/gpu", key: "$.pathParams.id" }] },
    request: {
        method: "POST",
        path: "/api/machine/quotes/{id}/actions/status",
    },
    input: { schema: { pathParams: purchaseId } },
});
