import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSitePageQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Page to Code",
        summary:
            "One whole web page as code, every section top to bottom, in the framework you ask for.",
        description: "Step two of extracting a whole website: one complete " +
            "page as code, every section in page order, each extracted in a " +
            "real browser the same way as the code endpoint, in Tailwind, " +
            "HTML, React, Vue, Elementor or Shopify. Each section carries " +
            "its own code, css, previewUrl and downloadUrl; pagePreviewUrl " +
            "is the whole page assembled, with a Download HTML button. Pick " +
            "pages with site/pages first (its suggested list covers every " +
            "layout once). A flat price per page, whatever its length.",
        docsUrl: "https://miromiro.app/api/docs/site-page",
        categories: ["web-extraction"],
        notes: [
            "complete is false when a page has more sections than fit in " +
            "one call: call again with the same url, framework and theme " +
            "to finish the pending ones at no charge.",
            "Pages past 14 sections list the rest under skipped; extract " +
            "any of them with the code endpoint and its selector.",
            "A finished page is cached for 24 hours: the same url, " +
            "framework and theme again costs 0 credits.",
        ],
    },
    request: { method: "GET", path: "/site/page" },
    input: { schema: { queryParams: zSitePageQueryParams } },
    usage: {
        /** 30 credits per page, flat — https://miromiro.app/api/pricing
         *  (2026-12-11); 0 for a cached page or a follow-up call that
         *  finishes an incomplete one. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { CREDIT: 30 } }),
    },
});
