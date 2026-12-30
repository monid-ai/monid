import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zStatuteSearchBody } from "./schema/inputs.ts";

/**
 * `POST /us/statutes/search`: the entry point to the corpus.
 *
 * BASE-PLUS-BODIES billing: the vendor charges the search 2 credits and
 * `includeBody` adds the ordinary 2-credit body price for each row that
 * actually comes back with text (live 2026-12-22: limit 1 with a body
 * reported 4). So a plain page of 10 is 2, and the same page with bodies is
 * 2 + 20 = 22.
 *
 * The vendor's own `creditsConsumed` settles the bill (provider
 * `consolidate`), so an empty page that Vaquill charges is charged: an
 * unfiltered search that matches nothing reported its full price (live
 * 2026-09-18, at the 4 credits it cost then). Vaquill refunds the search
 * line in two cases, and both reach the derived fold below because a 0
 * receipt claims nothing: a filtered search whose page is empty (live
 * 2026-12-13: 0), and a page served `rankingDegraded: true`, whose bodies
 * keep their charge.
 *
 * The two halves are counted differently on purpose. The ESTIMATE can only
 * promise against `limit`, which is the caller's own ceiling. The EVIDENCE
 * counts rows whose `body` actually arrived, because a section whose text
 * cannot be resolved comes back `body: null` and is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search US Law",
        summary: "Search US federal and state statutes, regulations, and " +
            "court rules by question or keyword.",
        description: "Hybrid semantic and keyword search over US primary " +
            "law: the United States Code, the Code of Federal Regulations, " +
            "statutory codes and administrative regulations for all 50 " +
            "states, DC and five territories, constitutions, court rules, " +
            "the Federal Register, executive orders, and agency guidance. " +
            "Returns ranked sections with actId, citation, title, " +
            "hierarchy breadcrumb, excerpt, relevanceScore, actStatus, " +
            "goodLawStatus, amendment years, cross-references, and " +
            "official source links (HTML, PDF, XML). Supports filters for " +
            "corpusType, state, code, title, chapter, part, source, " +
            "agency, status, year and publication-date windows, " +
            "exact-phrase and Boolean matching, field projection, and " +
            "inline full text. Suited for grounding answers in law, " +
            "compliance mapping, and multi-state comparison. Court " +
            "opinions are in the case-law search.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/search-us-statutes-constitutions-court-rules-and-executive-actions",
        categories: ["legal-research"],
        notes: [
            "2 credits per search. With includeBody: true, each result " +
            "that returns full text adds 2 credits.",
            "With includeBody: true, the hold covers full text for limit " +
            "results (10 when omitted) and the call pays only for the " +
            "results that return it.",
            "An empty result is an answer and costs the same. A filtered " +
            "search that matches nothing is free.",
            "Already know the citation? The citation resolver costs half " +
            "a search per citation and confirms the exact section. To read " +
            "one result in full, pass its actId to the section text " +
            "endpoint.",
            "offset goes up to 70 with matchType 'any' (the default) and up " +
            "to 10,000 with 'all', 'phrase' or 'boolean'. titleNumber needs " +
            "corpusType USC or CFR, and chapter and part need titleNumber or " +
            "code. Vaquill refuses other combinations with a 422, which is " +
            "not charged.",
        ],
    },
    request: { method: "POST", path: "/us/statutes/search" },
    // A page of 50 inline bodies is far slower than a bare search.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    input: {
        schema: {
            // The vendor's own documented defaults, materialized at the
            // binding (design D25: the mirror carries optionality only) for
            // the two the estimate reads, `limit` and `includeBody`. The
            // rest stay unset: an `offset` sent beside a `cursor` would
            // contradict it.
            body: zStatuteSearchBody.extend({
                limit: zStatuteSearchBody.shape.limit.unwrap().default(10),
                includeBody: zStatuteSearchBody.shape.includeBody.unwrap()
                    .default(false),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 2 },
                    label: "search",
                    description: "the ranked search, however deep the page",
                },
                body: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 2 },
                    label: "inline full text",
                    description: "one per hit that returns full text under " +
                        "includeBody, at the ordinary body price",
                },
            },
        },
        /** `limit` is the only body count a pre-run promise can read: it is
         *  the caller's own ceiling on rows. The settle counts what arrived
         *  instead, which is why a thin result set estimates high. */
        estimate: ({ data }) => {
            const bodies = data.input.body.includeBody
                ? data.input.body.limit
                : 0;
            return {
                counts: { call: 1, ...(bodies > 0 ? { body: bodies } : {}) },
            };
        },
        /** `call` is 1 when the page holds at least one hit and the ranking
         *  ran in full; an empty page counts 0, which is what a filtered
         *  miss costs (the vendor refunds it, so its 0 receipt claims
         *  nothing and this fold settles). An unfiltered empty page is
         *  charged, and its receipt is the claim that wins. `body` counts
         *  rows whose text ACTUALLY arrived: a hit whose text cannot be
         *  resolved returns `body: null` and is not charged. */
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const results = utils.json.optionalGet(data.output, "$.results");
            const rows = Array.isArray(results) ? results : [];
            const degraded = utils.json.optionalGet(
                data.output,
                "$.rankingDegraded",
            ) === true;
            const bodies = rows.filter((row) =>
                row !== null && typeof row === "object" &&
                !Array.isArray(row) && typeof row.body === "string" &&
                row.body.length > 0
            ).length;
            return {
                counts: {
                    call: paid && rows.length > 0 && !degraded ? 1 : 0,
                    ...(paid && bodies > 0 ? { body: bodies } : {}),
                },
            };
        },
    },
});
