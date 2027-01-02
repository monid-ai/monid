import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import {
    previewError,
    settlePreview,
    startPreview,
} from "../../monitor-preview.ts";
import { zSnapshot } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/v1/monitors/geo-vs-seo-visibility-monitor",
    meta: {
        displayName: "AI Citations and Organic Rankings",
        summary:
            "Compare visible AI citations, background links, and organic results.",
        description:
            "Find high-ranking pages that repeatedly miss visible AI citations. Compare attributed sources against rankings and dated backlink observations on the same market and model.",
        docsUrl: "https://api.unitcostlab.com/v1/monitors",
        categories: ["geo", "seo"],
        notes: [
            "One analysis costs $0.12 on success. Supply only authorized, de-identified snapshots.",
            "Confirm permission with authorized_deidentified. No data collection, background jobs or report subscriptions.",
            "Use public page paths only. An unavailable answer requires null citation and background lists.",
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
                product: "geo-vs-seo-visibility-monitor",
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
