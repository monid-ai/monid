import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zScopeState } from "../../schema/common.ts";

/**
 * `GET /us/statutes/coverage`: what is in the corpus, and how current.
 *
 * FREE. The only vaquill response whose body is a `{ data, meta }`
 * envelope, so its receipt (always 0) rides on `meta.creditsConsumed`; the
 * provider consolidate strips it there and the FREE model settles at zero.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Corpus Coverage",
        summary: "List which US law corpora are queryable in each " +
            "jurisdiction, with live section counts.",
        description: "The self-describing coverage matrix. Returns a " +
            "corpusTypes legend (what each token contains and whether it " +
            "is federal or state-scoped), per-jurisdiction section counts " +
            "by corpusType, totalSections, totalPassages, " +
            "stateCountWithData, and measuredAt. Supports one jurisdiction " +
            "at a time, and the lists of valid code and agency filter " +
            "values. Suited for learning what can be searched where before " +
            "treating an empty result as an absence, and for choosing " +
            "valid corpusType and state filters.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/coverage-matrix-by-jurisdiction-and-corpustype",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/statutes/coverage" },
    input: {
        schema: {
            queryParams: z.object({
                state: zScopeState.optional().describe(
                    "Return only this jurisdiction: a lowercase two-letter " +
                        "code or 'federal'. Recommended: the full matrix is " +
                        "about 0.7 MB.",
                ),
                include: z.array(z.enum(["codes", "billFacets", "agencies"]))
                    .min(1).optional().describe(
                        "Extra value lists: 'codes' (the code values search " +
                            "accepts, per state), 'agencies' (the agency " +
                            "slugs search accepts), 'billFacets' (filter " +
                            "values of held legislative bills).",
                    ),
            }).strict(),
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
