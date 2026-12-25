import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    previewError,
    settlePreview,
    startPreview,
} from "../../monitor-preview.ts";
import { zSnapshot } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/v1/monitors/competitor-ad-angle-tracker",
    meta: {
        displayName: "Competitor Ads and Brand Search",
        summary:
            "Compare advertising claims or recurring sponsored search domains.",
        description:
            "Compare creative angles and verified objections across complete advertising inventories. Alternatively, check recurring sponsored results while excluding owned and authorized domains.",
        docsUrl: "https://api.unitcostlab.com/v1/monitors",
        categories: ["company-enrichment", "seo"],
        notes: [
            "One analysis costs $0.08 on success. Supply only authorized, de-identified snapshots.",
            "Confirm permission with authorized_deidentified. No data collection, background jobs or report subscriptions.",
            "Keep the same scope throughout. Consolidate pages by time and use final public URLs free of secrets, personal data and click redirects.",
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
                product: "competitor-ad-angle-tracker",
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
