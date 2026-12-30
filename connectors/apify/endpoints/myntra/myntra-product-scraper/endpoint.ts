import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMyntraProductScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/myntra-product-scraper — List Myntra Products.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Myntra Products",
        summary: "Myntra.com products by keyword, listing URL, or product ID " +
            "with price, MRP, discount, coupon price, and stock per size.",
        description:
            "Scrapes Myntra, the Indian fashion store, by search keyword, " +
            "category or listing URL, product URL, or numeric product ID. " +
            "Returns brand, name, MRP, selling price, best coupon price, " +
            "discount, rating, sizes with stock, seller, images and link; " +
            "full detail adds all sellers, specs, offers and return rules. " +
            "Filters by gender, brand, colour, size, price, discount, rating. " +
            "One row per product.",
        docsUrl: "https://apify.com/khadinakbar/myntra-product-scraper",
        categories: ["myntra"],
        notes: [
            "Search and listing results bill as product cards; product IDs " +
            "and product URLs always bill at the product-detail rate, and " +
            "enrichDetails moves search and listing results to the detail " +
            "rate too.",
            "maxItems caps saved products across ALL inputs (a run total).",
        ],
    },
    endpoint: "/khadinakbar/myntra-product-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~myntra-product-scraper/runs",
    },
    input: {
        schema: {
            body: zMyntraProductScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); DEF 100 = published default,
                // CAP 5000 (cheap per-row actor; published maximum is 50000)
                maxItems: zMyntraProductScraperBody.shape.maxItems.unwrap()
                    .min(1).max(5000).default(100),
                // the detail add-on stays off unless asked
                enrichDetails: zMyntraProductScraperBody.shape.enrichDetails
                    .unwrap().default(false),
                // opt-in reviews: no reviews event on the live card yet (the
                // actor skips it uncharged); kept off at the binding
                includeReviews: zMyntraProductScraperBody.shape.includeReviews
                    .unwrap().default(false),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-08 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                product_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "product cards",
                    description: "search and listing results",
                    // vendor charge event: "product-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-08 GOLD tier
                    consumes: { credit: "default", amount: 0.00152 },
                },
                product_detailed: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "product details",
                    description:
                        "product IDs, product URLs, or enrichDetails results",
                    // vendor charge event: "product-detailed"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-08 GOLD tier
                    consumes: { credit: "default", amount: 0.0016 },
                },
            },
        },
        /** maxItems is a run total "across all inputs" (published text).
         *  Direct IDs / product URLs fill first at the detail rate; search
         *  and listing inputs fill the rest as cards, or at the detail rate
         *  when enrichDetails is on ("billed at the detail rate"). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const urls = body.startUrls ?? [];
            const productUrls = urls.filter((url) =>
                typeof url === "string" && /\/\d+\/buy/.test(url)
            ).length;
            const discovery = Boolean(body.search) ||
                (body.searches ?? []).length > 0 ||
                urls.length > productUrls;
            const direct = Math.min(
                body.maxItems,
                (body.productIds ?? []).length + productUrls,
            );
            if (body.enrichDetails) {
                return {
                    counts: {
                        product_scraped: 0,
                        product_detailed: discovery ? body.maxItems : direct,
                    },
                };
            }
            return {
                counts: {
                    product_scraped: discovery ? body.maxItems - direct : 0,
                    product_detailed: direct,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  rows split by the same input rules as the estimate. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const rawUrls = utils.json.optionalGet(body, "$.startUrls");
            const urls = Array.isArray(rawUrls) ? rawUrls : [];
            const productUrls = urls.filter((url) =>
                typeof url === "string" && /\/\d+\/buy/.test(url)
            ).length;
            const discovery =
                (utils.json.optionalStr(body, "$.search") ?? "") !== "" ||
                (utils.json.optionalLen(body, "$.searches") ?? 0) > 0 ||
                urls.length > productUrls;
            const enrich = utils.json.optionalGet(body, "$.enrichDetails") ===
                true;
            if (!discovery || enrich) {
                return {
                    counts: {
                        product_scraped: 0,
                        product_detailed: rows.length,
                    },
                };
            }
            const direct = (utils.json.optionalLen(body, "$.productIds") ?? 0) +
                productUrls;
            const detailed = Math.min(rows.length, direct);
            return {
                counts: {
                    product_scraped: rows.length - detailed,
                    product_detailed: detailed,
                },
            };
        },
    },
});
