import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAmazonBestsellersScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/amazon-bestsellers-scraper — List Amazon Best Sellers.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Amazon Best Sellers",
        summary: "Ranked Amazon chart products (Best Sellers, New Releases, " +
            "Movers & Shakers) across 23 marketplaces.",
        description:
            "Reads Amazon ranking charts (Best Sellers, New Releases, Movers " +
            "& Shakers, Most Wished For, Gift Ideas) by chart URL, or by " +
            "chart type, marketplace and category, browse node or every " +
            "department. Returns each ranked product with price, rating, " +
            "review count and optional rank change since the previous run. " +
            "One row per ranked product.",
        docsUrl: "https://apify.com/khadinakbar/amazon-bestsellers-scraper",
        categories: ["amazon"],
        notes: [
            "maxItemsPerCategory caps each chart (at most 100); " +
            "maxItemsTotal caps the whole run and must be at least 1 here " +
            "(the actor's 0 = unlimited mode is not exposed).",
            "trackChanges defaults to off here (the actor defaults it on and " +
            "keeps history in a named store in the caller's account).",
            "includeNoteRows (off by default) pushes free recordType 'note' " +
            "rows for empty or failed charts; they are never charged and " +
            "are not counted in usage.",
        ],
    },
    endpoint: "/khadinakbar/amazon-bestsellers-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~amazon-bestsellers-scraper/runs",
    },
    input: {
        schema: {
            body: zAmazonBestsellersScraperBody.extend({
                // per-chart knob, floored and capped at the binding so the
                // estimate is deducible (D25); default = the actor's
                // published default (100) = its published maximum
                maxItemsPerCategory: zAmazonBestsellersScraperBody.shape
                    .maxItemsPerCategory.unwrap().min(1).max(100).default(100),
                // run-total knob: published 0..1,000,000, default 0 (= no
                // total limit). The .min(1) floor removes the actor's
                // 0 = unlimited mode; default 100 (the ≤ 100 rule).
                maxItemsTotal: zAmazonBestsellersScraperBody.shape
                    .maxItemsTotal.unwrap().min(1).max(1000000).default(100),
                // the actor defaults rank tracking ON (writes a named store
                // in the caller's account); off unless asked
                trackChanges: zAmazonBestsellersScraperBody.shape.trackChanges
                    .unwrap().default(false),
                // free note rows; off unless asked (published default false)
                includeNoteRows: zAmazonBestsellersScraperBody.shape
                    .includeNoteRows.unwrap().default(false),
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
                bestseller_product: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // vendor charge event: "bestseller-product"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09 GOLD tier
                    consumes: { credit: "default", amount: 0.0035 },
                },
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
            },
        },
        /** maxItemsPerCategory is per chart ("Maximum number of ranked
         *  products to return per chart/category page"); maxItemsTotal is a
         *  run total ("Stop after this many products across all charts").
         *  Charts: one per Start URL; else every chosen chart type × every
         *  category / browse node (one cross-department chart when none),
         *  plus every department (upper bound 40 per type) when
         *  allDepartments, plus up to maxSubcategories subcategory charts
         *  when subcategories are followed. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const urls = (body.startUrls ?? []).length;
            const types = (body.chartTypes ?? []).length || 1;
            const targets = (body.categories ?? []).length +
                (body.categorySlug ? 1 : 0) +
                (body.browseNodeIds ?? []).length;
            const departments = body.allDepartments ? 40 * types : 0;
            // "Subcategory depth wins when set": the legacy switch only
            // applies when subcategoryDepth is absent
            const followsSubcategories = body.subcategoryDepth !== undefined
                ? body.subcategoryDepth > 0
                : body.includeSubcategories;
            const subcategories = followsSubcategories
                ? body.maxSubcategories ?? 50
                : 0;
            const charts = (urls > 0 ? urls : types * Math.max(1, targets)) +
                departments + subcategories;
            return {
                counts: {
                    bestseller_product: Math.min(
                        charts * body.maxItemsPerCategory,
                        body.maxItemsTotal,
                    ),
                },
            };
        },
        /** OVERRIDES the provider evidence: free recordType "note" rows
         *  (includeNoteRows) are not charged, so only the other rows count
         *  as products. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const products = rows.filter((row) =>
                utils.json.optionalGet(row, "$.recordType") !== "note"
            ).length;
            return { counts: { bestseller_product: products } };
        },
    },
});
