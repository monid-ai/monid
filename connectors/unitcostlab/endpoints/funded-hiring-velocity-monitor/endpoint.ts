import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    previewError,
    settlePreview,
    startPreview,
} from "../../monitor-preview.ts";
import { zSnapshot } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/v1/monitors/funded-hiring-velocity-monitor",
    meta: {
        displayName: "Hiring After Funding or a Federal Award",
        summary:
            "Compare deduplicated vacancies before and after a funding event.",
        description:
            "Track changes in open roles across employer snapshots. Distinguish an investment from a public award, confirm the recipient and match the hiring region.",
        docsUrl: "https://api.unitcostlab.com/v1/monitors",
        categories: ["jobs", "funding-data"],
        notes: [
            "One analysis costs $0.08 on success. Supply only authorized, de-identified snapshots.",
            "Confirm permission with authorized_deidentified. No data collection, background jobs or report subscriptions.",
            "Provide job_ids or board for each sample, never both. A date-only event requires its time zone.",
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
                product: "funded-hiring-velocity-monitor",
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
