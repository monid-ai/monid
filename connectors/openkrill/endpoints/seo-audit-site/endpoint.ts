import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "SEO Site Audit",
        summary: "Audit up to 25 pages of one website for SEO problems.",
        description:
            "Reads a site's own pages from its homepage and sitemap and " +
            "returns findings across them, including rules that compare " +
            "pages. 10 pages by default, 25 at most. A run stops after " +
            "about 40 seconds and says if the answer is partial. For one " +
            "page use /seo/audit-page, which costs far less.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["seo"],
    },
    endpoint: "/seo/audit-site",
    request: { method: "POST", path: "/seo-audit/tools/audit_site" },
    input: { schema: { body: zBody } },
    timeouts: { requestMs: 90_000, runMs: 100_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.03 },
        },
    },
});
