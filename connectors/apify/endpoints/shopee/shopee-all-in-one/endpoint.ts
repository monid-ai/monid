import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopeeAllInOneBody } from "./schema/inputs.ts";

/**
 * xtracto/shopee-scraper — one actor for keyword search, any Shopee URL,
 * product detail, category pages, and shop listings. PURE DATA: the async
 * machinery (lifecycle + fromError + the generic usage.evidence) is
 * inherited leaf-wise from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Shopee (All In One)",
        summary: "Scrape Shopee by keyword, any URL, product ids, category, " +
            "or shop across eleven marketplaces.",
        description: "Scrapes Shopee through five explicitly selected " +
            "modes: keyword search (with sort order and price filters), " +
            "any Shopee URL auto-detected, product detail by shop id and " +
            "item id, category pages, and shop listings. Returns one row " +
            "per product with name, price, rating, units sold, location, " +
            "and seller, optionally enriched (`fetchDetail`) with price " +
            "range, availability, category breadcrumb, and full shop " +
            "data. Supports Indonesia, Singapore, Malaysia, Thailand, the " +
            "Philippines, Vietnam, Brazil, Taiwan, Mexico, Colombia, and " +
            "Chile. Runs asynchronously.",
        docsUrl: "https://apify.com/xtracto/shopee-scraper",
        categories: ["shopee"],
        notes: [
            "`mode` is required and selects which of `keyword`, `url`, " +
            "`shopId`+`itemId`, `category`, or `shop` the run reads — the " +
            "actor ignores the fields belonging to the modes it is not in.",
            'The estimate is the `maxProducts` cap, but `mode: "detail"` ' +
            "returns a single product, so a detail run settles at one row " +
            "however high the cap is.",
            '`mode: "category"` is unavailable for Colombia (`co`) and ' +
            "Chile (`cl`) — neither market exposes public category pages.",
            "Full detail (description, brand, variants, attributes, image " +
            "gallery) is only returned for `id`, `sg`, `my`, `th`, and " +
            "`ph`; other markets return the lighter product card.",
            "The actor-start platform event is priced per GB and this " +
            "actor runs at 4 GB by default, so the settled start charge " +
            "is about $0.20 — roughly $0.15 above the pinned per-GB rate " +
            "(drift pins the published rate).",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased (endpoint paths are lowercase by schema); request.path
     *  carries the Store slug verbatim. */
    endpoint: "/xtracto/shopee-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/xtracto~shopee-scraper/runs",
    },
    // the actor's own published default run timeout is 3600 s
    // (defaultRunOptions.timeoutSecs, 2026-12-15) — twelve times the
    // provider's 300 s budget
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            // the primary limiting knob is stated by the caller (D25) —
            // the actor's published default (40) would silently price a
            // hold the caller never chose
            body: zShopeeAllInOneBody.required({ maxProducts: true }),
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
                    // vendor charge event: "apify-actor-start" — the
                    // published $0.05 is a per-GB rate and this actor runs
                    // at 4 GB, so the settled charge is $0.20 (see notes;
                    // the drift suite pins the published rate)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.05 },
                },
                default_dataset_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    description:
                        "the platform's per-row dataset charge — one per " +
                        "product the actor stores",
                    // vendor charge event: "apify-default-dataset-item"
                    // ($5 per 1,000 results)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.005 },
                },
            },
        },
        /** `maxProducts` is the actor's own cap for every mode, so the cap
         *  IS the promise (design D25) — it is required at the binding,
         *  and the settled count is the delivered rows. */
        estimate: ({ data }) => ({
            counts: { default_dataset_item: data.input.body.maxProducts },
        }),
    },
});
