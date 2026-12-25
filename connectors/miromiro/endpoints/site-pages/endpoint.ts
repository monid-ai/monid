import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSitePagesQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List Site Pages",
        summary:
            "Every page of a website, grouped by layout, with the short list that covers each layout once. Free.",
        description: "Step one of extracting a whole website, at no " +
            "charge: MiroMiro reads the site's sitemap (or its homepage " +
            "links when there is none) and groups pages that share one " +
            "layout (blog posts, products, docs, changelog entries) into " +
            "templates, since extracting 60 blog posts gives the same " +
            "layout 60 times. suggested is the short list that covers every " +
            "layout once, summary a ready-to-show sentence, and " +
            "creditsPerPage what site/page charges, so a whole-site job is " +
            "priced before anything is spent.",
        docsUrl: "https://miromiro.app/api/docs/site-pages",
        categories: ["web-extraction"],
        notes: [
            "Templates are grouped from the URLs alone (no page is loaded): " +
            "check an example before relying on one.",
            "Reads up to 5,000 sitemap URLs and lists up to 200 unique " +
            "pages; truncated says when a site has more.",
        ],
    },
    request: { method: "GET", path: "/site/pages" },
    input: { schema: { queryParams: zSitePagesQueryParams } },
    usage: {
        /** 0 credits on every plan — https://miromiro.app/api/pricing
         *  (2026-12-11). Kept on the credit meter, not FREE, so a future
         *  price would settle from the vendor's own count. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { CREDIT: 0 } }),
    },
});
