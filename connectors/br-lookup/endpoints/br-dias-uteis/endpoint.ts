import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zIsoDate } from "../../schema/common.ts";

/** GET /v1/br/dias-uteis — Brazil business days (dias uteis) between two dates */
export default defineEndpoint({
    meta: {
        displayName: "Brazil business days (dias uteis) between two dates",
        summary:
            "Count of Brazil business days (dias úteis) between two dates.",
        description:
            "Official source: computed from Brazilian federal holiday law. Data date: the requested range. Answers: count of Brazil business days (dias úteis) between two dates. Input: query de and ate, YYYY-MM-DD. Output fields: dias_uteis. Example: /v1/br/dias-uteis?de=2026-01-05&ate=2026-01-30. Price: US$0.001.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/dias-uteis" },
    input: {
        schema: {
            queryParams: z.object({
                de: zIsoDate,
                ate: zIsoDate,
            }).strict(),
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
