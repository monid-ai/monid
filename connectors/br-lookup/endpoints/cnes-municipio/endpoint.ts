import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zIbgeMunicipio } from "../../schema/common.ts";

/** GET /v1/saude/cnes — Brazil health facilities in one municipality */
export default defineEndpoint({
    meta: {
        displayName: "Brazil health facilities in one municipality",
        summary: "Brazil health facilities (CNES) in one IBGE municipality.",
        description:
            "Official source: Datasus CNES public facilities file. Data date: field fetched_at, cached. Answers: Brazil health facilities (CNES) in one IBGE municipality. Input: query municipio, IBGE code. Output fields: estabelecimentos. Example: /v1/saude/cnes?municipio=355030. Price: US$0.002. Public facility data, not medical advice.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/saude/cnes" },
    input: {
        schema: {
            queryParams: z.object({
                municipio: zIbgeMunicipio,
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
