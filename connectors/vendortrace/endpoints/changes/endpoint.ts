import { defineEndpoint } from "@shared/core";
import { zChangesQueryParams } from "./schema/inputs.ts";

/** GET /v1/changes — change history. Inherits the provider's $0.02
 *  non-empty page. */
export default defineEndpoint({
    meta: {
        displayName: "Find Company Changes",
        summary: "Website changes and buying triggers at companies: " +
            "vendors added or dropped, pricing, hiring.",
        description: "Find why-now triggers for outbound: what changed at a " +
            "company between two reads of its own public footprint. " +
            "$0.02 per non-empty page; an empty page is free. Eight " +
            "change types: a vendor added or removed, an ad channel " +
            "launched or paused, a trust center launched, a pricing " +
            "motion change, an AI bot policy change and a new hiring " +
            "trigger. Each row has the domain, change type, vendor, " +
            "detection time and evidence. Filter by domain, by vendor " +
            "(who just adopted or dropped a tool), by change type and " +
            "by recency up to 365 days. Will not: reach back before " +
            "VendorTrace began tracking a company, or cover companies " +
            "outside its shared index. Next: vendortrace#v1/stack for " +
            "a company's current signals.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-news", "company-enrichment"],
        notes: [
            "$0.02 per page that returns at least one change. An empty " +
            "page is free.",
            "An empty page is not proof that nothing changed: history " +
            "exists only from when a company was first tracked, and " +
            "meta.note states the coverage.",
            "Paging reaches a limited depth: when offset + limit goes " +
            "past it the API answers 422. Narrow the window or add a " +
            "filter instead.",
        ],
    },
    request: { method: "GET", path: "/v1/changes" },
    input: { schema: { queryParams: zChangesQueryParams } },
});
