import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOhfaxDocumentBody } from "../../schema/inputs.ts";

/** POST /api/v1/quotes — Check a Fax */
export default defineEndpoint({
    meta: {
        displayName: "Check a Fax",
        summary: "Check a fax number and PDF before sending. Free.",
        description: "Checks that the number can be faxed and the PDF can " +
            "be read, and returns the page count, the price and any " +
            "warnings. Warnings cover pages larger than fax paper and " +
            "numbers that look like cell phones. Nothing is sent: use " +
            "/send for that. /send runs the same checks, so this step is " +
            "optional.",
        categories: ["fax"],
    },
    endpoint: "/quote",
    request: { method: "POST", path: "/api/v1/quotes" },
    input: {
        schema: { body: zOhfaxDocumentBody, queryParams: z.strictObject({}) },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        /** The rest of a quote is for paying at Oh Fax's own checkout. */
        fromResponse: ({ data, utils }) =>
            utils.json.pick(data.output, [
                "$.to",
                "$.pages",
                "$.amount",
                "$.currency",
                "$.line_type",
                "$.warnings",
            ]),
    },
});
