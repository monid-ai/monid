import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { purchaseId } from "../../schema/inputs.ts";
export default defineEndpoint({
    endpoint: "/gpu/terminate/{id}",
    meta: {
        displayName: "GPU terminate",
        summary:
            "Owned purchase action; native transport supplies scoped tokens and reconciles confirmed refunds without rebilling.",
        categories: ["gpu-compute"],
    },
    resources: { releases: [{ id: "ukiyo/gpu", key: "$.pathParams.id" }] },
    request: {
        method: "POST",
        path: "/api/machine/quotes/{id}/actions/terminate",
    },
    timeouts: { requestMs: 30000, runMs: 1800000, pollMs: 10000 },
    lifecycle: {
        start: async ({ utils }) => {
            const r = await utils.request().catch(() => undefined);
            if (!r) return { kind: "RUNNING", pollAfterMs: 10000 };
            if (
                r.status >= 400 && r.status < 500 && r.status !== 408 &&
                r.status !== 429
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: r.status,
                    output: r.body,
                };
            }
            return r.status === 200 &&
                    utils.json.optionalGet(r.body, "$.reconciled") === true
                ? { kind: "COMPLETED", httpStatus: 200, output: r.body }
                : { kind: "RUNNING", pollAfterMs: 10000 };
        },
        poll: async ({ data, utils }) => {
            let r = await utils.http({
                method: "POST",
                path: "/api/machine/quotes/" + data.input.pathParams!.id +
                    "/actions/status",
                body: {},
            }).catch(() => undefined);
            if (
                r?.status === 200 &&
                utils.json.optionalGet(r.body, "$.reconciled") !== true &&
                utils.json.optionalStr(r.body, "$.purchase.status") === "ACTIVE"
            ) r = await utils.request().catch(() => undefined);
            if (
                r && r.status >= 400 && r.status < 500 &&
                r.status !== 408 && r.status !== 429
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: r.status,
                    output: r.body,
                };
            }
            return r?.status === 200 &&
                    utils.json.optionalGet(r.body, "$.reconciled") === true
                ? { kind: "COMPLETED", httpStatus: 200, output: r.body }
                : { kind: "RUNNING", pollAfterMs: 10000 };
        },
    },
    input: {
        schema: {
            pathParams: purchaseId,
            body: z.strictObject({ terminateAuthorized: z.literal(true) }),
        },
    },
});
