import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zRegistro } from "../../schema/common.ts";

/** GET /v1/saude/cmed/{registro} — Brazil CMED maximum medicine prices */
export default defineEndpoint({
    meta: {
        displayName: "Brazil CMED maximum medicine prices",
        summary: "Brazil CMED maximum medicine prices by registration number.",
        description:
            "Official source: CMED/ANVISA public price ceilings. Data date: field fetched_at, cached. Answers: Brazil CMED maximum medicine prices by registration number. Input: path registro. Output fields: precos. Example: /v1/saude/cmed/1558404790029. Price: US$0.002. Public price cap, not medical advice.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/saude/cmed/{registro}" },
    input: {
        schema: {
            pathParams: z.object({
                registro: zRegistro,
            }).strict(),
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
