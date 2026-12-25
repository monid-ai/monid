import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    previewError,
    settlePreview,
    startPreview,
} from "../../monitor-preview.ts";
import { zSnapshot } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/v1/monitors/patent-prior-art-timeline",
    meta: {
        displayName: "Patent Prior Art Timeline",
        summary:
            "Order potential prior art by supported public disclosure dates.",
        description:
            "Compare index leads, original publications and preprints against a research cutoff. Examine evidence gaps before relying on a date. This research aid cannot determine legal novelty.",
        docsUrl: "https://api.unitcostlab.com/v1/monitors",
        categories: ["legal-research", "academic-search"],
        notes: [
            "One analysis costs $0.12 on success. Supply only authorized, de-identified snapshots.",
            "Confirm permission with authorized_deidentified. No data collection, background jobs or report subscriptions.",
            "Use public source URLs free of secrets and personal data. Establish publication separately from filing dates and preprint submission times.",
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
                product: "patent-prior-art-timeline",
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
            consumes: { credit: "default", amount: 0.12 },
        },
        consolidate: settlePreview,
    },
    output: { fromError: previewError },
});
