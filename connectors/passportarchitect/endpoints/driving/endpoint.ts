import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/driving — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Driving Rules for US Licences by Country",
        summary: "Get whether a US driving licence can be exchanged, and the " +
            "driving side.",
        description:
            "Whether a US citizen who becomes resident in one country " +
            "can exchange a US driving licence without the full test, " +
            "and the side of the road people drive on.",
        notes: [
            "Ordinary car licences only. The answer can depend on the " +
            "US state that issued the licence.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/driving" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "driving rules for US licences",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
