import { defineProvider, presets } from "@shared/core";

/**
 * Channel3 (channel3.ai) — one product catalog across retailers: product
 * search by text or image URL, retailer URL lookup, product detail with
 * every offer, similar products, browse by brand / store / category, and
 * the brand, category and website vocabularies the product filters take.
 * Fifteen synchronous calls on ONE host with ONE `x-api-key` header.
 *
 * BILLING: the vendor meters one pool of credits, published at $0.007 each
 * (https://channel3.ai/docs/pricing, read 2026-11-26): search, image
 * search, lookup, browse and similar draw one credit per call; product
 * detail and the brand, category and website reads are free. The $/credit
 * conversion is the broker card's, not the doc's. No response carries a
 * meter, so there is no `consolidate`: the derived fold is the bill, and
 * `provider.test.ts` holds the fifteen draws as literals. Each endpoint
 * owns its model; the four product-page endpoints own their estimate and
 * evidence too, because a provider-level quantities fn would fall through
 * to the free and flat endpoints, which have no metered line to count.
 *
 * OUTPUT: Channel3 returns what it pays the operating account per sale on
 * offers (`max_commission_rate`) and on brands and websites
 * (`best_commission_rate`). Those are the account's affiliate terms, not
 * product data, so the provider removes them at any depth from every 2xx
 * output and passes everything else through. The six endpoints that return
 * buy links replace this hook with one that also adds the vendor's
 * required disclosure; an endpoint hook REPLACES the provider's, so theirs
 * repeats the omit.
 *
 * Timeouts mirror the v1 endpoint-execution config (60 s request, 75 s
 * run); the slowest call in v1's live drills took 19 s.
 */
export default defineProvider({
    name: "channel3",
    meta: {
        displayName: "Channel3",
        summary: "Search products across retailers, with offers, prices, " +
            "and variants.",
        description: "Product search across retailers with canonical " +
            "product ids, retailer offers, variants and structured " +
            "attributes, plus retailer URL lookup, product detail, similar " +
            "products, browsing by brand, store or category, and brand, " +
            "category and retailer lookups. Search by text, by a public " +
            "image URL, or both, in default, keyword or agentic mode, " +
            "filtered by brand, retailer, category, price, sale, condition, " +
            "availability, color, attribute and dimension. Product ids are " +
            "stable across calls; offers, prices and buy links are live.",
        homepageUrl: "https://channel3.ai",
        docsUrl: "https://channel3.ai/docs",
        notes: [
            "HTTP 429 from the vendor (a quota shared by every caller) is " +
            "returned as provider data and not charged. Wait 5 seconds, " +
            "then retry.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.trychannel3.com" },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    usage: {
        /** THE credit system: Channel3 meters one pool of credits. */
        credits: { default: { label: "Channel3 credits" } },
    },
    output: {
        /** Strip the account's commission rates, at any depth. The omit is
         *  DEEP on purpose: offers are nested under every product. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "max_commission_rate",
                "best_commission_rate",
            ]),
    },
});
