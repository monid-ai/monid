import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAcademicResearchBody } from "./schema/inputs.ts";
import { zAcademicResearchOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/academic-research — Academic paper search.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: this actor publishes no start event. It bills `paper` per
 * paper row, `citation` per citing-work row of a followed paper, and the
 * one-time `report` for the research brief. Rates are the Business-tier
 * (GOLD) prices read from
 * `GET /v2/acts/AdmiralCapy~academic-research` pricingInfos on 2026-12-07.
 *
 * THREE metered lines, so this doc owns both usage functions: the
 * provider's generic evidence would key every row to one line.
 */
export default defineEndpoint({
    meta: {
        displayName: "Academic Research",
        summary: "Search OpenAlex, Crossref and PubMed in one call and get " +
            "merged paper rows.",
        description: "Takes a research question, a list of DOIs or one " +
            "paper to follow, and returns one row per paper with its " +
            "abstract, authors, venue, year, citation count and " +
            "open-access link, merged by DOI across the three sources. " +
            "The optional research brief carries the DOI of every line it " +
            "uses.",
        docsUrl: "https://apify.com/admiralcapy/academic-research",
        categories: ["academic-search"],
        notes: [
            "A paper that is not delivered is not charged.",
            "Following a paper bills each citing work as `citation`; its " +
            "references bill as `paper`.",
            "The brief is charged once, at the $0.035 rate, when " +
            "`includeReport` is on (the actor's default).",
        ],
    },
    endpoint: "/admiralcapy/academic-research",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~academic-research/runs",
    },
    input: {
        schema: {
            body: zAcademicResearchBody,
        },
    },
    output: { schema: zAcademicResearchOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                paper: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "papers",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.0035 },
                },
                citation: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "citing works",
                    description: "works that cite a followed paper",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.0007 },
                },
                report: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "research briefs",
                    description: "the sourced brief, written once per run " +
                        "when includeReport is on",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.035 },
                },
            },
        },
        // The paper count is known only after the run; the brief is gated
        // by the input (the actor's own default is on).
        estimate: ({ data }) => {
            const body = data.input.body ?? {};
            const report = body.includeReport !== false;
            return {
                counts: {
                    paper: 0,
                    ...(report ? { report: 1 } : {}),
                },
            };
        },
        /** A row whose `relation` is `citation` bills `citation`; every
         *  other row is a paper. A row with no `relation` still bills as a
         *  paper (vendor drift bills, never gives away a paper). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let papers = 0;
            let citations = 0;
            for (const row of rows) {
                if (utils.json.optionalGet(row, "$.relation") === "citation") {
                    citations += 1;
                } else {
                    papers += 1;
                }
            }
            const body = data.input.body ?? {};
            const report = utils.json.optionalGet(body, "$.includeReport") !==
                false;
            return {
                counts: {
                    paper: papers,
                    ...(citations > 0 ? { citation: citations } : {}),
                    ...(report ? { report: 1 } : {}),
                },
            };
        },
    },
});
