import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { EXPERIMENTAL_NOTE } from "../../schema/common.ts";
import { zMetixResearchersDetailBody } from "./schema/inputs.ts";

/** POST /entity/v1/researchers/detail-by-id — read researcher records for IDs a
 *  search returned, three credits per five records found. */
export default defineEndpoint({
    meta: {
        displayName: "Read Researcher Records",
        summary:
            "Turn researcher IDs from a search into full academic records.",
        description: "Read academic researcher records for encrypted string " +
            "researcher IDs returned by metix#v1/researchers/query, or " +
            "found on a paper record (`researcher_ids` and " +
            "`authors.researcher.id`), up to 100 IDs per request. A record " +
            "carries the name, headline, interests, research fields and " +
            "topics, the institution on the latest papers, every " +
            "affiliation with its first and last year and paper count, the " +
            "paper count and last paper year, citations, h-index and " +
            "i10-index with their recent figures, `metrics_source` naming " +
            "where those figures come from, and the Google Scholar, DBLP, " +
            "OpenAlex, ORCID and homepage links. `_source` narrows the " +
            "record by field path; `aliases` and `citations_by_year` come " +
            "back only when named there. An ID that resolves to nothing is " +
            "reported as not found and costs nothing. Charged per five " +
            "records found.",
        docsUrl: "https://platform.metix.ai/docs/api/researchers",
        categories: ["academic-search", "people-enrichment"],
        notes: [
            EXPERIMENTAL_NOTE,
            "A researcher record carries no email, phone or LinkedIn link, " +
            "and its ID is not a profile ID: " +
            "metix#entity/v1/profiles/detail-by-id refuses it.",
            "Two researchers can share a name. Compare affiliations and " +
            "topics before treating two records as one person.",
        ],
    },
    request: { method: "POST", path: "/entity/v1/researchers/detail-by-id" },
    // No tightening of the ID array — see profiles-detail.
    input: { schema: { body: zMetixResearchersDetailBody } },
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
            counts: { "RESULT": data.input.body.researcher_ids.length },
        }),
    },
});
