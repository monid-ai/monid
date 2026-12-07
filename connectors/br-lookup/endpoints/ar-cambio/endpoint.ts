import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/cambio — Argentina official dollar (dolar oficial), BCRA retail and wholesale */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina official dollar (dolar oficial), BCRA retail and wholesale",
        summary:
            "Argentina official dollar (dolar oficial) — latest BCRA retail seller and wholesale USD/ARS rates.",
        description:
            "Official source: BCRA monetary statistics API v4, series 4 and 5. Data date: field fecha on each series, cached 1h. Answers: Argentina official dollar (dolar oficial) — latest BCRA retail seller and wholesale USD/ARS rates. Input: none. Output fields: series (id, nome, fecha, valor). Example: /v1/ar/cambio. Price: US$0.002. Blue, MEP and CCL quotes are at /v1/ar/dolares.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/cambio" },
    input: {
        schema: {
            queryParams: zNoQuery,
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
