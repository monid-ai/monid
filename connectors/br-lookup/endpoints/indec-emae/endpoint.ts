import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/indec/emae — Argentina INDEC EMAE monthly economic activity */
export default defineEndpoint({
    meta: {
        displayName: "Argentina INDEC EMAE monthly economic activity",
        summary:
            "Argentina monthly economic activity (EMAE, índice 2004=100), original and seasonally adjusted.",
        description:
            "Official source: INDEC EMAE via datos.gob.ar series API (CC BY 4.0). Data date: field fecha_dato, cached 6h. Answers: Argentina monthly economic activity (EMAE, índice 2004=100), original and seasonally adjusted. Input: none. Output fields: original, desestacionalizado, variacion_mensual_desestacionalizada_calculada. Example: /v1/ar/indec/emae. Price: US$0.001. Not GDP and not a forecast.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/indec/emae" },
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
