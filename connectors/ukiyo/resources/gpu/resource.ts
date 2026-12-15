import { defineResource, resourceUsage } from "@shared/core";
import { z } from "zod";
export default defineResource({
    slug: "gpu",
    meta: {
        displayName: "Ukiyo GPU rental",
        summary:
            "Owned prepaid GPU block; keep reconciliation active until termination and refund credit are confirmed.",
    },
    data: z.strictObject({}),
    usage: resourceUsage.free(),
    lifecycle: {
        verify: async ({ data, utils }) => {
            const r = await utils.http({
                method: "POST",
                path: "/api/machine/quotes/" + data.resource.externalId +
                    "/actions/status",
                body: {},
            });
            if (r.status !== 200) throw Error("GPU_STATUS_UNAVAILABLE");
            return {
                active: utils.json.optionalGet(r.body, "$.reconciled") !== true,
            };
        },
        release: async ({ data, utils }) => {
            let r = await utils.http({
                method: "POST",
                path: "/api/machine/quotes/" + data.resource.externalId +
                    "/actions/terminate",
                body: { terminateAuthorized: true },
            });
            if (
                r.status === 202 || (r.status === 200 &&
                    utils.json.optionalGet(r.body, "$.reconciled") !== true)
            ) {
                r = await utils.http({
                    method: "POST",
                    path: "/api/machine/quotes/" + data.resource.externalId +
                        "/actions/status",
                    body: {},
                });
            }
            if (
                r.status !== 200 ||
                utils.json.optionalGet(r.body, "$.reconciled") !== true
            ) throw Error("GPU_TERMINATION_OR_REFUND_PENDING");
            return { released: true };
        },
    },
});
