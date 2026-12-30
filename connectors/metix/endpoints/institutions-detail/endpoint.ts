import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { EXPERIMENTAL_NOTE } from "../../schema/common.ts";
import { zMetixInstitutionsDetailBody } from "./schema/inputs.ts";

/** POST /entity/v1/institutions/detail-by-id — read institution records for IDs a
 *  search returned, three credits per five records found. */
export default defineEndpoint({
    meta: {
        displayName: "Read Research Institution Records",
        summary: "Turn institution IDs from a search into institution records.",
        description: "Read research institution records for encrypted string " +
            "institution IDs returned by metix#v1/institutions/query, or " +
            "found on a researcher or paper record, up to 100 IDs per " +
            "request. A record carries the name, aliases, acronyms, " +
            "country, city, type (education, company, government and so " +
            "on), and the ROR and OpenAlex identifiers. `_source` narrows " +
            "the record by field path. An ID that resolves to nothing is " +
            "reported as not found and costs nothing. Charged per five " +
            "records found.",
        docsUrl: "https://platform.metix.ai/docs/api/institutions",
        categories: ["academic-search"],
        notes: [EXPERIMENTAL_NOTE],
    },
    request: { method: "POST", path: "/entity/v1/institutions/detail-by-id" },
    // No tightening of the ID array — see profiles-detail.
    input: { schema: { body: zMetixInstitutionsDetailBody } },
    usage: {
        /** `GET /contract`: 3 * ceil(successful_record_count / 5) off
         *  `found`, 2xx with a non-empty result only. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 5,
            label: "records",
            consumes: { credit: "default", amount: 3 },
        },
        /** Every requested ID, priced as though it resolves — see
         *  profiles-detail. */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.institution_ids.length },
        }),
    },
});
