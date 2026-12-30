import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGooglePatentsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/google-patents-scraper — Search Google Patents.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Google Patents",
        summary: "Search Google Patents by keyword, company, inventor or " +
            "number, with claims, citations and family data.",
        description:
            "Searches Google Patents across USPTO, EPO, WIPO, JPO, CN, KR " +
            "and 100+ other offices by keywords or search links, company " +
            "(assignee), inventor, or known patent numbers, and can follow " +
            "patent families and citation networks. Returns title, dates, " +
            "status, owners and inventors; deep rows add abstract, claims, " +
            "CPC classes, citations, legal events and expiry. One row per " +
            "patent.",
        docsUrl: "https://apify.com/khadinakbar/google-patents-scraper",
        categories: ["patents", "academic-search"],
        notes: [
            "Rows bill as patent_found in basic depth and as " +
            "patent_detailed when enrichmentDepth is deep or mode is " +
            "details, family or citationNetwork (those modes are always " +
            "deep).",
        ],
    },
    endpoint: "/khadinakbar/google-patents-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~google-patents-scraper/runs",
    },
    input: {
        schema: {
            body: zGooglePatentsScraperBody.extend({
                // the limiting knob, a RUN total ("Most patent rows to
                // return in total"), floored and capped at the published
                // range 1..5000 so the estimate is deducible (D25); default
                // = the actor's published default 50
                maxResults: zGooglePatentsScraperBody.shape.maxResults
                    .unwrap().min(1).max(5000).default(50),
                // picks the billed line (basic → patent_found, deep →
                // patent_detailed); bound at the published default
                enrichmentDepth: zGooglePatentsScraperBody.shape
                    .enrichmentDepth.unwrap().default("basic"),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-29 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                patent_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "basic patent records",
                    description: "enrichmentDepth basic in modes search, " +
                        "byAssignee and byInventor",
                    // vendor charge event: "patent-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-29 GOLD tier
                    consumes: { credit: "default", amount: 0.0015 },
                },
                patent_detailed: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "deep patent records",
                    description: "enrichmentDepth deep, or modes details, " +
                        "family and citationNetwork",
                    // vendor charge event: "patent-detailed"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-29 GOLD tier
                    consumes: { credit: "default", amount: 0.0032 },
                },
            },
        },
        /** maxResults caps the whole run (all queries, links, companies,
         *  inventors and citation steps together); details mode returns
         *  at most one row per patentId. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const deep = body.enrichmentDepth === "deep" ||
                body.mode === "details" || body.mode === "family" ||
                body.mode === "citationNetwork";
            const rows = body.mode === "details"
                ? Math.min(body.maxResults, (body.patentIds ?? []).length)
                : body.maxResults;
            return {
                counts: {
                    patent_found: deep ? 0 : rows,
                    patent_detailed: deep ? rows : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: every dataset row is one patent
         *  record, billed on the line its depth selects (the landscape
         *  summary goes to the OUTPUT record, not the dataset). */
        evidence: ({ data }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body;
            const deep = body.enrichmentDepth === "deep" ||
                body.mode === "details" || body.mode === "family" ||
                body.mode === "citationNetwork";
            return {
                counts: {
                    patent_found: deep ? 0 : rows.length,
                    patent_detailed: deep ? rows.length : 0,
                },
            };
        },
    },
});
