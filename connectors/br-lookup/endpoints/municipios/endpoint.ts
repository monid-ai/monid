import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zUf } from "../../schema/common.ts";

/** GET /v1/ibge/municipios — Brazil municipalities (municipios IBGE) in a state */
export default defineEndpoint({
    meta: {
        displayName: "Brazil municipalities (municipios IBGE) in a state",
        summary: "Municipalities in one Brazilian state (UF), with IBGE codes.",
        description:
            "Official source: IBGE localidades API. Data date: field fetched_at, cached 7 days. Answers: municipalities in one Brazilian state (UF), with IBGE codes. Input: query uf, two letters. Output fields: total, municipios (id, nome). Example: /v1/ibge/municipios?uf=SC. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ibge/municipios" },
    input: {
        schema: {
            queryParams: z.object({
                uf: zUf,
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
