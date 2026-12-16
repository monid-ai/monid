import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zRegistro } from "../../schema/common.ts";

/** GET /v1/saude/anvisa/{registro} — Brazil medicine registration by number */
export default defineEndpoint({
    meta: {
        displayName: "Brazil medicine registration by number",
        summary: "Brazil medicine registration (registro ANVISA) by number.",
        description:
            "Official source: ANVISA public medicine registry. Data date: field fetched_at, cached. Answers: Brazil medicine registration (registro ANVISA) by number. Input: path registro. Output fields: produto, situacao, titular. Example: /v1/saude/anvisa/125680259. Price: US$0.002. Public reference data, not medical advice.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/saude/anvisa/{registro}" },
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
