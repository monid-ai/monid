import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { EXPERIMENTAL_NOTE, QUERY_NOTES } from "../../schema/common.ts";
import { zMetixInstitutionsQueryBody } from "./schema/inputs.ts";

/** POST /v1/institutions/query — structured search over institutions, three credits
 *  per 25 institution IDs returned. */
export default defineEndpoint({
    meta: {
        displayName: "Find Research Institutions",
        summary:
            "Resolve a university, lab or company named on papers to its institution ID.",
        description:
            "Search the institutions named on academic papers with a " +
            "boolean query tree: name, aliases, acronyms, country, city, " +
            "type, and ROR or OpenAlex identifier. Use it to turn a name " +
            "such as MIT into the institution ID that " +
            "metix#v1/researchers/query and metix#v1/papers/query filter " +
            "on, since one acronym belongs to several institutions. Returns " +
            "encrypted string institution IDs and a `total`, never record " +
            "data: read the records with " +
            "metix#entity/v1/institutions/detail-by-id, 100 IDs at a time. " +
            "A valid query with no matches is a 200 with an empty list and " +
            "costs nothing. Charged per 25 IDs returned.",
        docsUrl: "https://platform.metix.ai/docs/api/institutions",
        categories: ["academic-search"],
        notes: [
            ...QUERY_NOTES,
            EXPERIMENTAL_NOTE,
            "An institution here is one that papers name. A company's " +
            "employer record is a different dataset, " +
            "metix#v1/companies/query, and the two kinds of ID are not " +
            "interchangeable.",
        ],
    },
    request: { method: "POST", path: "/v1/institutions/query" },
    // `size` REQUIRED at the binding — see people-query.
    input: {
        schema: { body: zMetixInstitutionsQueryBody.required({ size: true }) },
    },
    usage: {
        /** `GET /contract`: 3 * ceil(successful_result_count / 25) off
         *  `institution_ids`, 2xx with a non-empty result only. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 25,
            label: "institution IDs",
            consumes: { credit: "default", amount: 3 },
        },
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.size },
        }),
    },
});
