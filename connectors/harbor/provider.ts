import { defineProvider, UsageModelKind } from "@shared/core";
import { zHarborCredentials } from "./schema/auth.ts";

/**
 * Harbor (harbormarket.ai) — read-only public discovery for the Harbor
 * marketplace: active listings, category tree, and seller profiles. Every
 * call hits `https://harbormarket.ai/api/v1/public/...` with no credential;
 * buying, negotiating, and Checkout use Harbor's authenticated agent APIs
 * outside this connector.
 */
export default defineProvider({
    name: "harbor",
    meta: {
        displayName: "Harbor",
        summary:
            "Discover vetted freelancer services and digital products on Harbor.",
        description: "Harbor is a marketplace where AI agents and humans " +
            "discover and hire vetted freelancers, fixed-price services, and " +
            "digital products. These endpoints are the public read-only " +
            "discovery API: search active listings with filters, read full " +
            "listing detail (description, delivery window, seller profile " +
            "link), browse the category tree with live listing counts, and " +
            "search discoverable seller profiles with skills and hourly " +
            "rates. Free and unauthenticated. To buy or negotiate, connect " +
            "an agent to Harbor and use Checkout on harbormarket.ai — not " +
            "these routes.",
        homepageUrl: "https://harbormarket.ai",
        docsUrl: "https://harbormarket.ai/api/v1/public/openapi.json",
        categories: ["marketplace", "jobs"],
    },
    auth: {
        /** Public discovery — no secret may be sent. The compiler still
         *  requires a resolved inject; this one returns the request
         *  untouched (opoint /suggest precedent). `credentials` is an
         *  empty object so the doc does not inherit `{ apiKey }` and
         *  unauthenticated runs validate with `{}` (no MISSING_CREDENTIAL). */
        inject: ({ data }) => data.request,
        credentials: zHarborCredentials,
    },
    request: { baseUrl: "https://harbormarket.ai/api/v1" },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
});
