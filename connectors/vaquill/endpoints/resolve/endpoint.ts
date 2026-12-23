import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zStatuteResolveBody } from "./schema/inputs.ts";

/**
 * `POST /us/statutes/resolve`: turn Bluebook citations into sections.
 *
 * The vendor bills PER CITATION SUBMITTED (1 credit since its 2026-12-17
 * price cut), most misses included: verified live 2026-09-17, one
 * resolvable and one nonsense citation billed both, with `resolvedCount: 1`.
 * THE CALLER PAYS PER CITATION RESOLVED, as the hosted connector bills it.
 * A miss is free to the caller and the broker absorbs the vendor's credit
 * for it, so the endpoint's own `consolidate` never adopts the vendor's
 * claim and the count that settles is `resolvedCount`, read off the answer
 * rather than worked out from the receipt. A 0 receipt bills nothing. The
 * ESTIMATE still promises every distinct citation, because a pre-run hook
 * cannot know which will resolve; a batch with misses settles below it,
 * never above.
 *
 * Vaquill also publishes a single-citation `GET` at this same path. It is
 * not ported: the batch form takes one citation just as happily, at the
 * same per-citation price, and two endpoints cannot share one identity.
 */
export default defineEndpoint({
    meta: {
        displayName: "Resolve Legal Citations",
        summary: "Resolve up to 50 Bluebook citation strings to the exact " +
            "US law sections they name.",
        description: "Turn citations a lawyer or a model wrote into the " +
            "sections they name, confirmed against the corpus: one " +
            "citation or a whole brief's worth in a single call. Returns " +
            "results (one entry per distinct citation: resolved, the " +
            "echoed inputCitation, the parsed pinpoint subsection, and the " +
            "full section record with actId, citation, hierarchy, status, " +
            "and official source links), count, and resolvedCount. " +
            "Supports federal statutes and regulations, state statutes and " +
            "regulations, court rules, and constitutions, with state and " +
            "corpusType to disambiguate shared citation forms. Suited for " +
            "verifying citations in model output and for getting an actId " +
            "without paying for a search. resolved: false means " +
            "unverified, not repealed.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/resolve-many-citations-at-once",
        categories: ["legal-research"],
        notes: [
            "1 credit per citation that resolves. Citations that do not " +
            "resolve, and duplicates, are free; the hold covers every " +
            "distinct citation submitted.",
            "The cap is 50 UNIQUE citations, applied AFTER duplicates are " +
            "collapsed, so sixty repeats of one citation is one citation " +
            "and is accepted. The schema bounds the raw list at 500; the " +
            "post-collapse cap is the vendor's own 422.",
            "For case citations, use the case-law resolver: this endpoint " +
            "reads no case citations.",
        ],
    },
    request: { method: "POST", path: "/us/statutes/resolve" },
    input: { schema: { body: zStatuteResolveBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "resolved citations",
            description: "one per citation that resolves; a miss is free",
        },
        /** DISTINCT citations. The vendor collapses duplicates BEFORE it
         *  prices the batch, so counting the raw list would promise sixty
         *  credits for sixty copies of one citation that bill once
         *  (verified live). `Set` is not a whitelisted closed-term global,
         *  so the distinct count is an indexOf filter over the array. */
        estimate: ({ data }) => {
            const cites = data.input.body.citations;
            return {
                counts: {
                    RESULT: cites.filter((cite, at) =>
                        cites.indexOf(cite) === at
                    ).length,
                },
            };
        },
        /** Citations that RESOLVED: the vendor's own `resolvedCount`, and
         *  0 when Vaquill charged nothing for the call. */
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const hits = utils.json.optionalGet(data.output, "$.resolvedCount");
            return {
                counts: {
                    RESULT: typeof receipt === "number" && receipt > 0 &&
                            typeof hits === "number" && hits > 0
                        ? Math.floor(hits)
                        : 0,
                },
            };
        },
        /** The provider-wide receipt strip, without the claim: the
         *  vendor's charge covers every citation submitted, and the caller
         *  pays only for the ones that resolved. The claim stays empty, so
         *  the derived fold (1 per resolved citation) settles; the
         *  difference is the broker's cost. */
        consolidate: ({ data, utils }) => ({
            credits: {},
            output: utils.json.pluck(data.output, "$.creditsConsumed").rest,
        }),
    },
});
