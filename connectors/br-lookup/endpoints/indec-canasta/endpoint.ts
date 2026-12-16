import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRegion } from "../../schema/common.ts";

/** GET /v1/ar/indec/canasta — Argentina basic baskets (canasta basica CBA/CBT) by region */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina basic baskets (canasta basica CBA/CBT) by region",
        summary: "Argentina basic food and total baskets (CBA/CBT) by region.",
        description:
            "Official source: INDEC canasta básica open data. Data date: field fecha, cached 6h. Answers: Argentina basic food and total baskets (CBA/CBT) by region. Input: query region, for example patagonia. Output fields: fecha, canastas. Example: /v1/ar/indec/canasta?region=patagonia. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/indec/canasta" },
    input: {
        schema: {
            queryParams: z.object({
                region: zRegion,
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
