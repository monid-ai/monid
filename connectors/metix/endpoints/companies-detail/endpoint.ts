import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMetixCompaniesDetailBody } from "./schema/inputs.ts";

/** POST /entity/v1/companies/detail-by-id — read company records for IDs
 *  a search returned, one credit per five records found. */
export default defineEndpoint({
    meta: {
        displayName: "Read Company Records",
        summary: "Turn company IDs from a search into full firmographics.",
        description:
            "Read company records for encrypted string company IDs returned " +
            "by metix#v1/companies/query, up to 100 IDs per request. The " +
            "default record carries the name, website, LinkedIn page and " +
            "followers, industry and keywords, company type, whether it " +
            "sells B2B, headcount and size band, founding year, and the " +
            "headquarters city, state and country. `_source` chooses fields " +
            "by path instead, and is the only way to get the ones left out " +
            "by default: headcount_growth_yoy_pct, last_funding (date and " +
            "amount), stock_listings, the full headquarters address, and " +
            "the Facebook and X pages. An ID that resolves to nothing is " +
            "reported as not found and costs nothing. Charged per five " +
            "records found.",
        docsUrl: "https://platform.metix.ai/docs/api/companies",
        categories: ["company-enrichment"],
    },
    request: { method: "POST", path: "/entity/v1/companies/detail-by-id" },
    // No tightening — see profiles-detail.
    input: { schema: { body: zMetixCompaniesDetailBody } },
    usage: {
        /** `GET /contract`: ceil(successful_record_count / 5) off `found`,
         *  2xx with a non-empty result only. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 5,
            label: "records",
            consumes: { credit: "default", amount: 1 },
        },
        /** The vendor's own `preflightMaxCost`:
         *  ceil(requested_record_count / 5) — every requested ID priced
         *  as though it resolves, which is the honest worst case. Metix
         *  counts the IDs as sent and the settle reads `found`, which counts
         *  each record once, so a repeated ID is estimated high and settled
         *  low. High is the safe direction for a pre-run hold. */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.company_ids.length },
        }),
    },
});
