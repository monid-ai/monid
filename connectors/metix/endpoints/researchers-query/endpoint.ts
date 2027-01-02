import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { EXPERIMENTAL_NOTE, QUERY_NOTES } from "../../schema/common.ts";
import { zMetixResearchersQueryBody } from "./schema/inputs.ts";

/** POST /v1/researchers/query — structured search over researchers, three credits
 *  per 25 researcher IDs returned. */
export default defineEndpoint({
    meta: {
        displayName: "Find Researchers",
        summary:
            "Find academic researchers by the papers they wrote, their institution or their citations.",
        description:
            "Search academic researchers with a boolean query tree over the " +
            "documented field list: name, research field, topics, " +
            "interests, latest and past institutions, country, h-index, " +
            "i10-index, citations, paper count, year of the last paper, and " +
            "Google Scholar, DBLP, OpenAlex or ORCID identifier. The " +
            "has_paper scope finds people by what they published (title, " +
            "abstract, venue, year and the other paper fields) and adds " +
            "`matched_papers`, each researcher's count of matching papers. " +
            "Returns encrypted string researcher IDs and a `total`, never " +
            "record data: read the records with " +
            "metix#entity/v1/researchers/detail-by-id, 100 IDs at a time. " +
            "To filter by institution, resolve its ID first with " +
            "metix#v1/institutions/query. A valid query with no matches is " +
            "a 200 with an empty list and costs nothing. Charged per 25 IDs " +
            "returned.",
        docsUrl: "https://platform.metix.ai/docs/api/researchers",
        categories: ["academic-search", "people-enrichment"],
        notes: [
            ...QUERY_NOTES,
            EXPERIMENTAL_NOTE,
            "For a topic, search the papers through has_paper: `interests` " +
            "and `headline` come from a Google Scholar page, which a " +
            "minority of researchers have.",
            "has_paper is the whole `where` or one direct condition of the " +
            "top-level `all`, at most once. Papers by more than 65,536 " +
            "researchers in total are refused with " +
            "`paper_condition_too_broad`: narrow them, or send paper_match " +
            "top.",
            "Citation figures come from one source per person, Google " +
            "Scholar or OpenAlex, and the two count differently.",
        ],
    },
    request: { method: "POST", path: "/v1/researchers/query" },
    // `size` REQUIRED at the binding — see people-query.
    input: {
        schema: { body: zMetixResearchersQueryBody.required({ size: true }) },
    },
    usage: {
        /** `GET /contract`: 3 * ceil(successful_result_count / 25) off
         *  `researcher_ids`, 2xx with a non-empty result only. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 25,
            label: "researcher IDs",
            consumes: { credit: "default", amount: 3 },
        },
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.size },
        }),
    },
});
