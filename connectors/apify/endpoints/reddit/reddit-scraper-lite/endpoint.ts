import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zRedditScraperLiteBody } from "./schema/inputs.ts";
import { zRedditScraperLiteOutput } from "./schema/output.ts";

/**
 * trudax/reddit-scraper-lite — Pull Reddit Posts. Pure data; the async machinery
 * (lifecycle + fromError + usage.evidence + usage.consolidate) is
 * inherited leaf-wise from
 * the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "Pull Reddit Posts",
        summary: "Scrape Reddit posts, comments, communities, and user " +
            "profiles without login.",
        description: "Scrapes Reddit posts, comments, communities, and user " +
            "profiles without login. Returns post and comment " +
            "content with metadata, community information, and user " +
            "data. Supports limiting by number of posts or items " +
            "with results exported in multiple formats.",
        docsUrl: "https://apify.com/trudax/reddit-scraper-lite",
        categories: ["reddit"],
    },
    /** PUBLIC identity: the actor's own slug path (design D22) —
     *  mechanically derived from request.path, pinned for readability. */
    endpoint: "/trudax/reddit-scraper-lite",
    request: {
        method: "POST",
        path: "/v2/acts/trudax~reddit-scraper-lite/runs",
    },
    // v1 parity (reconcile 2026-09-16): v1 ran this actor at 600 s.
    timeouts: { runMs: 600_000 },
    input: {
        schema: {
            // maxItems is the PRIMARY limiting knob — required at the
            // binding (even though the actor publishes a default): the
            // estimate must be deducible to price the hold (D24/D25)
            body: zRedditScraperLiteBody.required({ maxItems: true }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zRedditScraperLiteOutput },
    usage: {
        model: {
            // trudax repriced 2026-12-03: the `actor-start-gb` event is
            // gone and `result` is $0.001 at GOLD (/v2/acts pricingInfo;
            // Apify quote 2026-12-09). Platform usage is billed to us on
            // top (isPPEPlatformUsagePaidByUser: true, $0.00-0.08 per run
            // over 200 runs, 2026-12-15 to 2026-12-17) and is not on this
            // card.
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "results",
            // vendor charge event: "result"
            consumes: { credit: "default", amount: 0.001 },
        },
        /** maxItems caps the run exactly (v1 LIMIT_IS_EXACT) — required
         *  at the binding, so the estimate is pure arithmetic, no
         *  fallbacks (D24). */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.maxItems },
        }),
    },
});
