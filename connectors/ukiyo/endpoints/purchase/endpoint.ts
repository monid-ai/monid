import { defineEndpoint } from "@shared/core";
import { purchase } from "../../schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Rent GPU with Monid",
        summary:
            "Authorize a capped x402 GPU block using Monid payment infrastructure. No Ukiyo account or key.",
        categories: ["gpu-compute"],
        notes: [
            "Requires native-payment transport binding. The binding validates the exact quote and obtains Monid authorization before signing. Its debit receipt must be adopted by the hosted run settlement, never charged twice.",
            "A pending payment keeps the same request and signed authorization; never replace the requestId after an uncertain response.",
        ],
    },
    request: { method: "POST", path: "/api/machine/gpu-blocks" },
    input: { schema: { body: purchase } },
    resources: {
        provisions: [{
            id: "ukiyo/gpu",
            seed: ({ data, utils }) => ({
                resource: "ukiyo/gpu",
                externalId: utils.json.str(data.output, "$.purchaseId"),
                identifier: utils.json.str(data.output, "$.purchaseId"),
                data: {},
            }),
        }],
    },
    usage: {
        credits: { default: { label: "USD native payment receipt" } },
        model: {
            kind: "PER_UNIT",
            unit: "CREDIT",
            consumes: { credit: "default", amount: 0.01 },
        },
        estimate: ({ data }) => ({
            counts: { CREDIT: data.input.body.maxPriceMinor },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                CREDIT: utils.json.optionalNum(
                    data.output,
                    "$.payment.debitedMinor",
                ) ?? 0,
            },
        }),
    },
    lifecycle: {
        start: async ({ utils }) => {
            const r = await utils.request();
            return r.status === 202
                ? { kind: "RUNNING", pollAfterMs: 1000 }
                : { kind: "COMPLETED", httpStatus: r.status, output: r.body };
        },
        poll: async ({ utils }) => {
            const r = await utils.request();
            return r.status === 202
                ? { kind: "RUNNING", pollAfterMs: 1000 }
                : { kind: "COMPLETED", httpStatus: r.status, output: r.body };
        },
    },
});
