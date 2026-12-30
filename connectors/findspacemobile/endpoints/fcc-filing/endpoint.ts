import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFccFilingQueryParams } from "./schema/inputs.ts";

/**
 * GET /fcc-filing — filing metadata plus a page of stored text.
 *
 * TEXT-OR-FREE at $0.03: a filing with no stored document text answers
 * `hasStoredText: false`, `billable: false`, and `resultCount: 0`, and
 * bills zero. PER_CALL cannot express that, so the model is PER_UNIT
 * RESULT at $0.03 and evidence counts 1 only when stored text exists.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get FCC Filing",
        summary:
            "Get one FCC filing by id, with a page of stored document text.",
        description: "The stored record for one FCC filing id returned by " +
            "findspacemobile#fcc-filings: title, filer, company, dates, " +
            "source, status, docket or file number, documents, and a page " +
            "of stored document text when FindSpaceMobile holds it. Text " +
            "is paged with `text_offset` and `text_limit`; follow " +
            "`text.truncated` for the rest. When no stored text exists " +
            "the response sets `hasStoredText: false`, `billable: false`, " +
            "`resultCount: 0`, and `documentText` to an empty string, and " +
            "the call is free. Metadata without text is still returned. A " +
            "filing is not a grant. Search first if you do not already " +
            "have the id.",
        docsUrl: "https://findspacemobile.com/fcc-filings",
        categories: ["government-data"],
        notes: [
            "$0.03 per call when stored document text exists. Free when " +
            "the filing has no stored text (`hasStoredText: false`, " +
            "`billable: false`).",
            "`id` is a required query parameter. text_offset defaults to " +
            "0. text_limit defaults to 4000 and is capped at 16000.",
            "An unknown id answers 404 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/fcc-filing" },
    input: {
        schema: {
            queryParams: zFccFilingQueryParams.extend({
                text_offset: zFccFilingQueryParams.shape.text_offset.unwrap()
                    .default(0),
                text_limit: zFccFilingQueryParams.shape.text_limit.unwrap()
                    .default(4000),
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
            const billable = utils.json.optionalGet(
                data.output,
                "$.billable",
            ) === true;
            return {
                counts: { RESULT: hasStoredText && billable ? 1 : 0 },
            };
        },
    },
});
