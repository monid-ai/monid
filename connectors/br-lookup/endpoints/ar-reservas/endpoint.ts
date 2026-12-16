import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/bcra/reservas — Argentina BCRA international reserves (reservas internacionales) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina BCRA international reserves (reservas internacionales)",
        summary: "Argentina international reserves (reservas internacionales).",
        description:
            "Official source: BCRA public statistics. Data date: field fecha, cached 6h. Answers: Argentina international reserves (reservas internacionales). Input: none. Output fields: fecha, valor. Example: /v1/ar/bcra/reservas. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/bcra/reservas" },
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
