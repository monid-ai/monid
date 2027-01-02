import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zFilingGetPathParams,
    zFilingGetQueryParams,
} from "./schema/inputs.ts";

/**
 * GET /filings/{id} — single FCC filing metadata plus paginated stored
 * document text from the archive.
 *
 * Bills $0.03 when stored document text exists (`hasStoredText: true` and
 * `billable: true`), and $0 when no stored text is available.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get FCC Filing",
        summary:
            "Get one FCC filing by id, with paginated stored document text.",
        description:
            "Fetch the stored record for one FCC filing id returned by " +
            "`fcc-filing-alerts#filings/search`: title, filer, company, " +
            "companies, dates, source, status, docket or file number, " +
            "documents, and a paginated slice of stored document text " +
            "from the archive when available. Page text with `text_offset` " +
            "and `text_limit`; check `text.truncated` for more. When no " +
            "stored text exists the response sets `hasStoredText: false`, " +
            "`billable: false`, `resultCount: 0`, and `documentText` to an " +
            "empty string, and the call is free. Metadata without text is " +
            "still returned. A filing is not a grant.",
        docsUrl: "https://fccfilingalerts.com",
        categories: ["government-data"],
        notes: [
            "$0.03 per call when stored document text exists. Free when " +
            "the filing has no stored text (`hasStoredText: false`, " +
            "`billable: false`).",
            "`id` is a required path parameter. text_offset defaults to 0. " +
            "text_limit defaults to 4000 and is capped at 16000.",
            "An unknown id answers 404 and is not charged.",
        ],
    },
    endpoint: "/filings/{id}",
    request: { method: "GET", path: "/filings/{id}" },
    input: {
        schema: {
            pathParams: zFilingGetPathParams,
            queryParams: zFilingGetQueryParams.extend({
                text_offset: zFilingGetQueryParams.shape.text_offset.unwrap()
                    .default(0),
                text_limit: zFilingGetQueryParams.shape.text_limit.unwrap()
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
