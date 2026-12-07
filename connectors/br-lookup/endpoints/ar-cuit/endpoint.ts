import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCuit, zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/cuit/{cuit}/digitos — Argentina CUIT check digit validation (digito verificador) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina CUIT check digit validation (digito verificador)",
        summary: "Is this Argentina CUIT check digit valid?",
        description:
            "Official source: none. Local CUIT check-digit math, no tax-agency lookup. Data date: none. Answers: is this Argentina CUIT check digit valid? Input: path cuit, 11 digits. Output fields: valido. Example: /v1/ar/cuit/30000000007/digitos. Price: US$0.001. Does not return a tax record.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/cuit/{cuit}/digitos" },
    input: {
        schema: {
            pathParams: z.object({
                cuit: zCuit,
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
