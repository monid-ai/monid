import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/provincias — List of Argentine provinces (official jurisdictions) */
export default defineEndpoint({
    meta: {
        displayName: "List of Argentine provinces (official jurisdictions)",
        summary:
            "Official list of the 24 Argentine provinces (provincias) and their ids.",
        description:
            "Official source: Georef API, datos.gob.ar. Data date: field fetched_at, cached 7 days. Answers: official list of the 24 Argentine provinces (provincias) and their ids. Input: none. Output fields: provincias (id, nombre), total. Example: /v1/ar/provincias. Price: US$0.001. Municipalities are not included.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/provincias" },
    input: {
        schema: {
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
