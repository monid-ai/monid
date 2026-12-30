import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { EXPERIMENTAL_NOTE, QUERY_NOTES } from "../../schema/common.ts";
import { zMetixPapersQueryBody } from "./schema/inputs.ts";

/** POST /v1/papers/query — structured search over papers, three credits
 *  per 25 paper IDs returned. */
export default defineEndpoint({
    meta: {
        displayName: "Find Papers",
        summary:
            "Search academic papers by title, abstract, author, venue, year, field or citations.",
        description:
            "Search academic papers with a boolean query tree over the " +
            "documented field list: title, abstract, keywords, topics, " +
            "venue, publisher, research field, kind of work, year, " +
            "publication date, citations, authors and their institutions, " +
            "and DOI, arXiv, OpenAlex or DBLP identifier. The has_author " +
            "scope holds several conditions against ONE author. To list one " +
            "person's papers, filter `researcher_ids` by an ID from " +
            "metix#v1/researchers/query. Returns encrypted string paper IDs " +
            "and a `total`, never record data: read the records with " +
            "metix#entity/v1/papers/detail-by-id, 100 IDs at a time. A " +
            "valid query with no matches is a 200 with an empty list and " +
            "costs nothing. Charged per 25 IDs returned.",
        docsUrl: "https://platform.metix.ai/docs/api/papers",
        categories: ["academic-search"],
        notes: [
            ...QUERY_NOTES,
            EXPERIMENTAL_NOTE,
            "Every word of a `match` must appear, so put alternative " +
            "phrasings in one `any`: the word transformer does not find a " +
            "paper titled Attention Is All You Need.",
            "`abstract` exists only for papers with an arXiv version, so " +
            "search it together with `title`. One venue has many spellings " +
            "(NeurIPS, Neural Information Processing Systems).",
        ],
    },
    request: { method: "POST", path: "/v1/papers/query" },
    // `size` REQUIRED at the binding — see people-query.
    input: {
        schema: { body: zMetixPapersQueryBody.required({ size: true }) },
    },
    usage: {
        /** `GET /contract`: 3 * ceil(successful_result_count / 25) off
         *  `paper_ids`, 2xx with a non-empty result only. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 25,
            label: "paper IDs",
            consumes: { credit: "default", amount: 3 },
        },
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.size },
        }),
    },
});
