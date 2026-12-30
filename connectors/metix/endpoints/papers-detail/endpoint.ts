import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { EXPERIMENTAL_NOTE } from "../../schema/common.ts";
import { zMetixPapersDetailBody } from "./schema/inputs.ts";

/** POST /entity/v1/papers/detail-by-id — read paper records for IDs a
 *  search returned, three credits per five records found. */
export default defineEndpoint({
    meta: {
        displayName: "Read Paper Records",
        summary: "Turn paper IDs from a search into full paper records.",
        description:
            "Read academic paper records for encrypted string paper IDs " +
            "returned by metix#v1/papers/query, up to 100 IDs per request. " +
            "A record carries the title, the authors in byline order with a " +
            "researcher ID where the author is known, year and publication " +
            "date, venue, publisher, kind of work, research field, topics, " +
            "keywords, citation count, and the DOI, arXiv, OpenAlex and " +
            "DBLP identifiers with their links. `_source` narrows the " +
            "record by field path; `abstract` and `authors.institution_ids` " +
            "come back only when named there. An ID that resolves to " +
            "nothing is reported as not found and costs nothing. Charged " +
            "per five records found.",
        docsUrl: "https://platform.metix.ai/docs/api/papers",
        categories: ["academic-search"],
        notes: [
            EXPERIMENTAL_NOTE,
            "Full text is not included. Follow `doi_url` or `arxiv_url` for " +
            "the paper itself.",
        ],
    },
    request: { method: "POST", path: "/entity/v1/papers/detail-by-id" },
    // No tightening of the ID array — see profiles-detail.
    input: { schema: { body: zMetixPapersDetailBody } },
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
            counts: { "RESULT": data.input.body.paper_ids.length },
        }),
    },
});
