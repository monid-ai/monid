import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    previewError,
    settlePreview,
    startPreview,
} from "../../monitor-preview.ts";
import { zSnapshot } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/v1/monitors/saas-churn-trigger-digest",
    meta: {
        displayName: "SaaS Switching Triggers",
        summary:
            "Group explicit reasons users report for switching SaaS products.",
        description:
            "Analyze de-identified switch reports for two products. Separate direct reports from reposts, incentives and statements that do not establish an actual migration.",
        docsUrl: "https://api.unitcostlab.com/v1/monitors",
        categories: ["company-reviews"],
        notes: [
            "One analysis costs $0.08 on success. Supply only authorized, de-identified snapshots.",
            "Confirm permission with authorized_deidentified. No data collection, background jobs or report subscriptions.",
            "Select two distinct products. Supply reports or reviews per sample and keep both ends of each switch within the selected pair.",
            "Keep the request within 64 KiB. The gateway checks cross-field constraints before charging.",
        ],
    },
    request: { method: "POST", path: "/v1/monitors/preview" },
    input: {
        schema: {
            body: z.strictObject({
                authorized_deidentified: z.literal(true).describe(
                    "Confirm the right to submit this de-identified snapshot for analysis.",
                ),
                input: zSnapshot,
            }),
        },
        toRequest: ({ data, utils }) => ({
            body: {
                product: "saas-churn-trigger-digest",
                input:
                    utils.json.optionalGet(data.input.body ?? {}, "$.input") ??
                        null,
            },
        }),
    },
    lifecycle: { start: startPreview },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "snapshot analysis",
            consumes: { credit: "default", amount: 0.08 },
        },
        consolidate: settlePreview,
    },
    output: { fromError: previewError },
});
