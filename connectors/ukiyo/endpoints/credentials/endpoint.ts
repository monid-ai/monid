import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { purchaseId } from "../../schema/inputs.ts";
export default defineEndpoint({
    endpoint: "/gpu/credentials/{id}",
    meta: {
        displayName: "GPU credentials",
        summary:
            "Owned purchase action; native transport supplies scoped tokens and reconciles confirmed refunds without rebilling.",
        categories: ["gpu-compute"],
    },
    resources: { reads: [{ id: "ukiyo/gpu", key: "$.pathParams.id" }] },
    request: {
        method: "POST",
        path: "/api/machine/quotes/{id}/actions/status",
    },
    input: {
        schema: {
            pathParams: purchaseId,
            body: z.strictObject({ credentialsAuthorized: z.literal(true) }),
        },
    },
});
