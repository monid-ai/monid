import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFilingPathParams, zFilingQueryParams } from "./schema/inputs.ts";

/**
 * GET /filings/{id} — filing metadata plus paginated stored text.
 *
 * TEXT-OR-FREE at $0.03: a filing with no stored document text answers
 * `hasStoredText: false` (and typically `textUnavailable: true`) and
 * bills zero. PER_CALL cannot express that, so the model is PER_UNIT
 * RESULT at $0.03 and evidence counts 1 only when stored text exists.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get FCC Filing",
        summary:
            "Get one FCC filing by id, with paginated stored document text.",
        description: "The stored record for one FCC filing id returned by " +
            "findspacemobile#filings: title, filer, company, dates, " +
            "source, kind, status, docket or file number, and the stored " +
            "document text when FindSpaceMobile holds it. Text is " +
            "paginated (`page`, `pageSize`); follow `hasMoreText` for " +
            "the rest. When no stored text exists the response sets " +
            "`hasStoredText: false` and `textUnavailable: true`, and the " +
            "call is free. Metadata without text is still returned. A " +
            "filing is not a grant. Search first if you do not already " +
            "have the id.",
        docsUrl: "https://findspacemobile.com/fcc-filings",
        categories: ["government-data"],
        notes: [
            "$0.03 per call when stored document text exists. Free when " +
            "the filing has no stored text (`hasStoredText: false`).",
            "`id` goes in pathParams. Text paging goes in queryParams.",
            "An unknown id answers 404 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/filings/{id}" },
    input: {
        schema: {
            pathParams: zFilingPathParams,
            queryParams: zFilingQueryParams.extend({
                page: zFilingQueryParams.shape.page.unwrap().default(1),
                pageSize: zFilingQueryParams.shape.pageSize.unwrap().default(
                    8000,
                ),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.03 },
            label: "filing with text",
            description:
                "one per call that returns stored document text; a filing " +
                "with none is free",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const hasStoredText = utils.json.optionalGet(
                data.output,
                "$.hasStoredText",
            ) === true;
            return { counts: { RESULT: hasStoredText ? 1 : 0 } };
        },
    },
});
