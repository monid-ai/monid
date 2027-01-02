import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/programmes/{programme_id} — one structured programme record. Two
 *  lookups: a record holds several times what a five-field lookup does. */
export default defineEndpoint({
    meta: {
        displayName: "Get Residence Programme",
        summary: "Get one residence programme: thresholds, permit length, " +
            "family terms and the date verified.",
        description: "One named residence programme as a structured record: " +
            "status, minimum income, savings or investment with currency, " +
            "eligibility, permit and renewal length, presence rules, work " +
            "rights, family members, fees, and the path to permanent " +
            "residence or citizenship, each only where it was verified. " +
            "Includes the date it was last verified. Get ids free from " +
            "passportarchitect#v1/programmes. It describes the published " +
            "terms and does not decide whether a person qualifies.",
        notes: [
            "A null section or field was not verified. It does not mean " +
            "there is no such rule.",
            "A closed programme is still a record; the free list shows its " +
            "status first.",
            "An unknown id answers 404 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/programmes/{programme_id}" },
    input: {
        schema: {
            pathParams: z.object({
                programme_id: z.string()
                    .regex(/^[a-z]{2}-[a-z0-9-]{1,60}$/)
                    .describe(
                        "Programme id from passportarchitect#v1/programmes, " +
                            "such as pt-d8.",
                    ),
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "programme record",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
