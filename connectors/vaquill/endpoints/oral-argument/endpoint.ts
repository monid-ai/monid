import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOralArgumentId } from "../../schema/case-law.ts";

/**
 * `GET /us/oral-arguments/{argument_id}`: one oral argument.
 *
 * 1 credit, charged only when Vaquill's receipt is above 0: a call it refunds
 * (receipt 0 or none) is free; a 404 is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Oral Argument",
        summary: "Get one US court oral argument: case, date, length and " +
            "recording link.",
        description:
            "One oral argument by id: docket, court, case name, argument " +
            "date, length in seconds, the judges where recorded, and " +
            "sourceUrl, the court's own recording where one is linked. No " +
            "audio file or transcript is served.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/get-an-oral-argument",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/oral-arguments/{argument_id}" },
    input: {
        schema: {
            pathParams: z.object({ argument_id: zOralArgumentId }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "charged call",
            description: "1 when Vaquill charged the call, 0 when it " +
                "refunded it (creditsConsumed 0 or absent)",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            return { counts: { RESULT: paid ? 1 : 0 } };
        },
    },
});
