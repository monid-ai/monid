import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnes, zNoQuery } from "../../schema/common.ts";

/** GET /v1/saude/cnes/{cnes} — Brazil health facility by CNES code */
export default defineEndpoint({
    meta: {
        displayName: "Brazil health facility by CNES code",
        summary: "Brazil health facility record by CNES code.",
        description:
            "Official source: Datasus CNES public facilities file. Data date: field fetched_at, cached. Answers: Brazil health facility record by CNES code. Input: path cnes. Output fields: estabelecimento, municipio, tipo. Example: /v1/saude/cnes/24759. Price: US$0.002. Public facility data, not medical advice.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/saude/cnes/{cnes}" },
    input: {
        schema: {
            pathParams: z.object({
                cnes: zCnes,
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
