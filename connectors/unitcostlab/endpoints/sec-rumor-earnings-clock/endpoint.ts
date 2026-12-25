import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    previewError,
    settlePreview,
    startPreview,
} from "../../monitor-preview.ts";
import { zSnapshot } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/v1/monitors/sec-rumor-earnings-clock",
    meta: {
        displayName: "SEC Disclosures and Earnings Dates",
        summary: "Compare news and earnings dates with SEC filing times.",
        description:
            "Check syndicated claims, revisions, stale reporting and quarter mismatches against timestamped disclosures. Keep estimates separate from actual acceptance times.",
        docsUrl: "https://api.unitcostlab.com/v1/monitors",
        categories: ["equities", "company-news"],
        notes: [
            "One analysis costs $0.06 on success. Supply only authorized, de-identified snapshots.",
            "Confirm permission with authorized_deidentified. No data collection, background jobs or report subscriptions.",
            "Use an IANA time zone. News and SEC acceptance times cannot postdate the sample. A correction must identify a different filing.",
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
                product: "sec-rumor-earnings-clock",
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
            consumes: { credit: "default", amount: 0.06 },
        },
        consolidate: settlePreview,
    },
    output: { fromError: previewError },
});
