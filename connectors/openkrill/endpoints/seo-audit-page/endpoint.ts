import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "SEO Page Audit",
        summary: "Audit one public web page for SEO problems.",
        description:
            "Reads one page and its robots.txt and returns the SEO rules " +
            "that failed, grouped by priority, each with the fix, plus " +
            "the title, description, headings and other facts read. " +
            "robots.txt is respected. For a whole site use " +
            "/seo/audit-site. It does not measure speed, rankings or " +
            "traffic.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["seo"],
    },
    endpoint: "/seo/audit-page",
    request: { method: "POST", path: "/seo-audit/tools/audit_page" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.00015 },
        },
    },
});
